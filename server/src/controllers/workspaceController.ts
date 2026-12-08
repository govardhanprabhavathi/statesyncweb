import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { ConflictRecord } from "../models/ConflictRecord";
import { StateHistory } from "../models/StateHistory";
import { SyncOperation } from "../models/SyncOperation";
import { Workspace } from "../models/Workspace";
import { WorkspaceState } from "../models/WorkspaceState";
import { sanitizeUnsavedInputs } from "../services/syncService";
import { createInitialWorkspaceState } from "../services/workspaceTemplates";
import { emitWorkspacesUpdated, getSocketServer } from "../sockets/ioRegistry";
import { ApiError } from "../utils/ApiError";

const createWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Workspace name is required")
    .max(100, "Workspace name cannot exceed 100 characters"),
  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters")
    .optional()
    .default(""),
  template: z.enum(["blank", "analytics", "operations"]).optional().default("analytics"),
});

const updateWorkspaceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Workspace name cannot be empty")
    .max(100, "Workspace name cannot exceed 100 characters")
    .optional(),
  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters")
    .optional(),
});

const saveStateSchema = z.object({
  widgets: z.array(z.any()),
  uiState: z.object({
    activeTab: z.enum(["canvas", "preview", "data", "history"]).default("canvas"),
    selectedWidgetId: z.string().nullable().default(null),
    scrollY: z.number().min(0).default(0),
    openPanels: z
      .object({
        palette: z.boolean().default(true),
        inspector: z.boolean().default(true),
        activity: z.boolean().default(false),
      })
      .default({ palette: true, inspector: true, activity: false }),
    workflowStage: z
      .enum(["draft", "building", "review", "ready"])
      .default("building"),
    unsavedInputs: z.record(z.string(), z.unknown()).default({}),
  }),
  deviceId: z.string().optional(),
  deviceName: z.string().optional(),
  sourceTabId: z.string().optional(),
});

export async function listWorkspaces(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();

    const workspaces = await Workspace.find({ ownerId: req.user.id })
      .sort({ updatedAt: -1 })
      .lean();

    const workspaceIds = workspaces.map((w) => w._id);
    const states = await WorkspaceState.find({
      workspaceId: { $in: workspaceIds },
      ownerId: req.user.id,
    })
      .select("workspaceId revision uiState.workflowStage uiState.activeTab sessionMeta")
      .lean();

    const stateMap = new Map(
      states.map((s) => [s.workspaceId.toString(), s])
    );

    const openConflicts = await ConflictRecord.aggregate([
      {
        $match: {
          ownerId: new mongoose.Types.ObjectId(req.user.id),
          status: "open",
        },
      },
      { $group: { _id: "$workspaceId", count: { $sum: 1 } } },
    ]);
    const conflictMap = new Map(
      openConflicts.map((c) => [String(c._id), Number(c.count)])
    );

    const enriched = workspaces.map((ws) => {
      const wsState = stateMap.get(ws._id.toString());
      return {
        ...ws,
        id: ws._id.toString(),
        revision: wsState?.revision ?? ws.currentRevision,
        workflowStage: wsState?.uiState?.workflowStage ?? "building",
        activeTab: wsState?.uiState?.activeTab ?? "canvas",
        sessionMeta: wsState?.sessionMeta ?? null,
        openConflictCount: conflictMap.get(ws._id.toString()) ?? 0,
      };
    });

    res.status(200).json({
      success: true,
      workspaces: enriched,
    });
  } catch (error) {
    next(error);
  }
}

export async function createWorkspace(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const data = createWorkspaceSchema.parse(req.body);

    const initial = createInitialWorkspaceState(data.template);

    const workspace = await Workspace.create({
      ownerId: req.user.id,
      name: data.name,
      description: data.description,
      template: data.template,
      currentRevision: 1,
      widgetCount: initial.widgets.length,
      lastOpenedAt: new Date(),
    });

    const state = await WorkspaceState.create({
      workspaceId: workspace._id,
      ownerId: req.user.id,
      revision: 1,
      widgets: initial.widgets,
      uiState: initial.uiState,
      sessionMeta: {
        lastDeviceId: null,
        lastDeviceName: null,
        isDirty: false,
        interrupted: false,
        lastCapturedAt: new Date(),
      },
    });

    await StateHistory.create({
      workspaceId: workspace._id,
      ownerId: req.user.id,
      revision: 1,
      snapshotType: "manual",
      label: `Workspace initialized (${data.template})`,
      statePayload: {
        widgets: initial.widgets,
        uiState: initial.uiState,
      },
    });

    emitWorkspacesUpdated(req.user.id, "created", workspace._id.toString());

    res.status(201).json({
      success: true,
      workspace: {
        ...workspace.toObject(),
        id: workspace._id.toString(),
      },
      state,
    });
  } catch (error) {
    next(error);
  }
}

export async function getWorkspaceById(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const id = String(req.params.id ?? "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw ApiError.badRequest("Invalid workspace ID");
    }

    const workspace = await Workspace.findOne({
      _id: id,
      ownerId: req.user.id,
    });
    if (!workspace) {
      throw ApiError.notFound("Workspace not found");
    }

    workspace.lastOpenedAt = new Date();
    await workspace.save();

    let state = await WorkspaceState.findOne({
      workspaceId: workspace._id,
      ownerId: req.user.id,
    });

    if (!state) {
      const initial = createInitialWorkspaceState(workspace.template);
      state = await WorkspaceState.create({
        workspaceId: workspace._id,
        ownerId: req.user.id,
        revision: workspace.currentRevision,
        widgets: initial.widgets,
        uiState: initial.uiState,
      });
    }

    const openConflicts = await ConflictRecord.find({
      workspaceId: workspace._id,
      ownerId: req.user.id,
      status: "open",
    })
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json({
      success: true,
      workspace: {
        ...workspace.toObject(),
        id: workspace._id.toString(),
      },
      state,
      openConflicts,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateWorkspace(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const id = String(req.params.id ?? "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw ApiError.badRequest("Invalid workspace ID");
    }

    const updates = updateWorkspaceSchema.parse(req.body);
    const workspace = await Workspace.findOneAndUpdate(
      { _id: id, ownerId: req.user.id },
      updates,
      { returnDocument: "after" }
    );
    if (!workspace) {
      throw ApiError.notFound("Workspace not found");
    }

    emitWorkspacesUpdated(req.user.id, "updated", workspace._id.toString());

    res.status(200).json({
      success: true,
      workspace: {
        ...workspace.toObject(),
        id: workspace._id.toString(),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteWorkspace(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const id = String(req.params.id ?? "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw ApiError.badRequest("Invalid workspace ID");
    }

    const workspace = await Workspace.findOneAndDelete({
      _id: id,
      ownerId: req.user.id,
    });
    if (!workspace) {
      throw ApiError.notFound("Workspace not found");
    }

    await Promise.all([
      WorkspaceState.deleteMany({ workspaceId: workspace._id, ownerId: req.user.id }),
      StateHistory.deleteMany({ workspaceId: workspace._id, ownerId: req.user.id }),
      SyncOperation.deleteMany({ workspaceId: workspace._id, ownerId: req.user.id }),
      ConflictRecord.deleteMany({ workspaceId: workspace._id, ownerId: req.user.id }),
    ]);

    emitWorkspacesUpdated(req.user.id, "deleted", workspace._id.toString());

    res.status(200).json({
      success: true,
      message: "Workspace deleted successfully",
    });
  } catch (error) {
    next(error);
  }
}

export async function saveWorkspaceStateDirect(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const id = String(req.params.id ?? "");
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw ApiError.badRequest("Invalid workspace ID");
    }

    const parsed = saveStateSchema.parse(req.body);

    const workspace = await Workspace.findOne({
      _id: id,
      ownerId: req.user.id,
    });
    if (!workspace) throw ApiError.notFound("Workspace not found");

    const state = await WorkspaceState.findOne({
      workspaceId: workspace._id,
      ownerId: req.user.id,
    });
    if (!state) throw ApiError.notFound("Workspace state not found");

    const nextRevision = state.revision + 1;
    state.revision = nextRevision;
    state.widgets = parsed.widgets;
    state.uiState = {
      ...parsed.uiState,
      unsavedInputs: sanitizeUnsavedInputs(parsed.uiState.unsavedInputs),
    };
    state.sessionMeta = {
      lastDeviceId: parsed.deviceId ?? null,
      lastDeviceName: parsed.deviceName ?? null,
      isDirty: false,
      interrupted: false,
      lastCapturedAt: new Date(),
    };
    await state.save();

    workspace.currentRevision = nextRevision;
    workspace.widgetCount = parsed.widgets.length;
    workspace.lastOpenedAt = new Date();
    workspace.lastModifiedByDeviceId = parsed.deviceId ?? null;
    await workspace.save();

    const io = getSocketServer();
    if (io) {
      io.to(`workspace:${id}`).emit("workspace:state_updated", {
        workspaceId: id,
        state,
        sourceDeviceId: parsed.deviceId ?? null,
        sourceTabId: parsed.sourceTabId ?? null,
        outcome: "applied",
      });
    }
    emitWorkspacesUpdated(req.user.id, "updated", id);

    res.status(200).json({
      success: true,
      state,
    });
  } catch (error) {
    next(error);
  }
}
