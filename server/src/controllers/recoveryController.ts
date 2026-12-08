import { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { ConflictRecord } from "../models/ConflictRecord";
import { StateHistory } from "../models/StateHistory";
import { SyncOperation } from "../models/SyncOperation";
import { Workspace } from "../models/Workspace";
import { WorkspaceState } from "../models/WorkspaceState";
import {
  ClientStatePayload,
  resolveWorkspaceConflict,
} from "../services/syncService";
import { emitWorkspacesUpdated, getSocketServer } from "../sockets/ioRegistry";
import { ApiError } from "../utils/ApiError";

const createSnapshotSchema = z.object({
  label: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .optional()
    .default("Manual snapshot"),
  deviceId: z.string().optional(),
  deviceName: z.string().optional(),
});

const markInterruptedSchema = z.object({
  workspaceId: z.string().trim().min(1),
  interrupted: z.boolean(),
  deviceId: z.string().optional(),
  deviceName: z.string().optional(),
});

const resolveConflictSchema = z.object({
  strategy: z.enum(["keep_local", "keep_server", "field_merge"]),
  mergedState: z
    .object({
      widgets: z.array(z.any()),
      uiState: z.any(),
    })
    .optional(),
});

export async function listGlobalHistory(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const workspaceId =
      typeof req.query.workspaceId === "string" ? req.query.workspaceId : null;

    const filter: Record<string, unknown> = { ownerId: req.user.id };
    if (workspaceId) {
      if (!mongoose.Types.ObjectId.isValid(workspaceId)) {
        throw ApiError.badRequest("Invalid workspaceId filter");
      }
      filter.workspaceId = workspaceId;
    }

    const [snapshots, operations] = await Promise.all([
      StateHistory.find(filter)
        .sort({ createdAt: -1 })
        .limit(50)
        .populate("workspaceId", "name")
        .lean(),
      SyncOperation.find(filter)
        .sort({ createdAt: -1 })
        .limit(50)
        .populate("workspaceId", "name")
        .lean(),
    ]);

    res.status(200).json({
      success: true,
      snapshots: snapshots.map((s) => ({ ...s, id: s._id.toString() })),
      operations: operations.map((o) => ({ ...o, id: o._id.toString() })),
    });
  } catch (error) {
    next(error);
  }
}

export async function listWorkspaceHistory(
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
    if (!workspace) throw ApiError.notFound("Workspace not found");

    const [snapshots, operations] = await Promise.all([
      StateHistory.find({ workspaceId: workspace._id, ownerId: req.user.id })
        .sort({ createdAt: -1 })
        .limit(40)
        .lean(),
      SyncOperation.find({ workspaceId: workspace._id, ownerId: req.user.id })
        .sort({ createdAt: -1 })
        .limit(40)
        .lean(),
    ]);

    res.status(200).json({
      success: true,
      snapshots: snapshots.map((s) => ({ ...s, id: s._id.toString() })),
      operations: operations.map((o) => ({ ...o, id: o._id.toString() })),
    });
  } catch (error) {
    next(error);
  }
}

export async function createSnapshot(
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

    const body = createSnapshotSchema.parse(req.body ?? {});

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

    const snapshot = await StateHistory.create({
      workspaceId: workspace._id,
      ownerId: req.user.id,
      revision: state.revision,
      snapshotType: "manual",
      label: body.label,
      deviceId: body.deviceId ?? null,
      deviceName: body.deviceName ?? null,
      statePayload: {
        widgets: state.widgets,
        uiState: state.uiState,
      },
    });

    res.status(201).json({
      success: true,
      snapshot: {
        ...snapshot.toObject(),
        id: snapshot._id.toString(),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function restoreSnapshot(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const id = String(req.params.id ?? "");
    const historyId = String(req.params.historyId ?? "");
    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(historyId)
    ) {
      throw ApiError.badRequest("Invalid workspace or snapshot ID");
    }

    const [workspace, snapshot, state] = await Promise.all([
      Workspace.findOne({ _id: id, ownerId: req.user.id }),
      StateHistory.findOne({
        _id: historyId,
        workspaceId: id,
        ownerId: req.user.id,
      }),
      WorkspaceState.findOne({ workspaceId: id, ownerId: req.user.id }),
    ]);

    if (!workspace || !state) throw ApiError.notFound("Workspace not found");
    if (!snapshot) throw ApiError.notFound("Snapshot not found");

    const nextRevision = state.revision + 1;
    state.revision = nextRevision;
    state.widgets = snapshot.statePayload.widgets ?? [];
    state.uiState = snapshot.statePayload.uiState;
    state.sessionMeta = {
      ...state.sessionMeta,
      isDirty: false,
      interrupted: false,
      lastCapturedAt: new Date(),
    };
    await state.save();

    workspace.currentRevision = nextRevision;
    workspace.widgetCount = state.widgets.length;
    workspace.lastOpenedAt = new Date();
    await workspace.save();

    await StateHistory.create({
      workspaceId: workspace._id,
      ownerId: req.user.id,
      revision: nextRevision,
      snapshotType: "recovery",
      label: `Restored from "${snapshot.label}" (rev ${snapshot.revision})`,
      statePayload: snapshot.statePayload,
    });

    await SyncOperation.create({
      operationId: `restore-${historyId}-${Date.now()}`,
      workspaceId: workspace._id,
      ownerId: req.user.id,
      deviceId: "recovery-center",
      baseRevision: nextRevision - 1,
      resultingRevision: nextRevision,
      opType: "RESTORE_SNAPSHOT",
      changedKeys: ["workspace.state"],
      payload: { restoredFromHistoryId: historyId },
      status: "applied",
    });

    const io = getSocketServer();
    if (io) {
      io.to(`workspace:${id}`).emit("workspace:state_updated", {
        workspaceId: id,
        state,
        sourceDeviceId: "recovery-center",
        sourceTabId: null,
        outcome: "applied",
      });
    }
    emitWorkspacesUpdated(req.user.id, "updated", id);

    res.status(200).json({
      success: true,
      state,
      message: "Workspace restored successfully",
    });
  } catch (error) {
    next(error);
  }
}

export async function getRecoverableSessions(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();

    const workspaces = await Workspace.find({ ownerId: req.user.id })
      .sort({ lastOpenedAt: -1 })
      .lean();
    const states = await WorkspaceState.find({ ownerId: req.user.id }).lean();
    const stateMap = new Map(states.map((s) => [s.workspaceId.toString(), s]));

    const snapshotCounts = await StateHistory.aggregate([
      { $match: { ownerId: new mongoose.Types.ObjectId(req.user.id) } },
      { $group: { _id: "$workspaceId", count: { $sum: 1 } } },
    ]);
    const countMap = new Map(
      snapshotCounts.map((c) => [String(c._id), Number(c.count)])
    );

    const sessions = workspaces.map((ws) => {
      const wsState = stateMap.get(ws._id.toString());
      return {
        workspaceId: ws._id.toString(),
        workspaceName: ws.name,
        revision: wsState?.revision ?? ws.currentRevision,
        widgetCount: wsState?.widgets?.length ?? ws.widgetCount,
        workflowStage: wsState?.uiState?.workflowStage ?? "building",
        activeTab: wsState?.uiState?.activeTab ?? "canvas",
        scrollY: wsState?.uiState?.scrollY ?? 0,
        unsavedInputCount: Object.keys(wsState?.uiState?.unsavedInputs ?? {})
          .length,
        sessionMeta: wsState?.sessionMeta ?? null,
        snapshotCount: countMap.get(ws._id.toString()) ?? 0,
        lastOpenedAt: ws.lastOpenedAt,
      };
    });

    res.status(200).json({
      success: true,
      sessions,
    });
  } catch (error) {
    next(error);
  }
}

export async function markSessionInterrupted(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const data = markInterruptedSchema.parse(req.body);

    if (!mongoose.Types.ObjectId.isValid(data.workspaceId)) {
      throw ApiError.badRequest("Invalid workspaceId");
    }

    const state = await WorkspaceState.findOneAndUpdate(
      { workspaceId: data.workspaceId, ownerId: req.user.id },
      {
        "sessionMeta.interrupted": data.interrupted,
        "sessionMeta.isDirty": data.interrupted,
        ...(data.deviceId ? { "sessionMeta.lastDeviceId": data.deviceId } : {}),
        ...(data.deviceName
          ? { "sessionMeta.lastDeviceName": data.deviceName }
          : {}),
        "sessionMeta.lastCapturedAt": new Date(),
      },
      { returnDocument: "after" }
    );

    if (!state) throw ApiError.notFound("Workspace state not found");

    res.status(200).json({
      success: true,
      sessionMeta: state.sessionMeta,
    });
  } catch (error) {
    next(error);
  }
}

export async function listConflicts(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const status =
      req.query.status === "open" || req.query.status === "resolved"
        ? req.query.status
        : undefined;

    const filter: Record<string, unknown> = { ownerId: req.user.id };
    if (status) filter.status = status;

    const conflicts = await ConflictRecord.find(filter)
      .sort({ createdAt: -1 })
      .populate("workspaceId", "name")
      .lean();

    res.status(200).json({
      success: true,
      conflicts: conflicts.map((c) => ({
        ...c,
        id: c._id.toString(),
      })),
    });
  } catch (error) {
    next(error);
  }
}

export async function resolveConflictHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const conflictId = String(req.params.conflictId ?? "");
    const body = resolveConflictSchema.parse(req.body);

    const { conflict, state } = await resolveWorkspaceConflict({
      ownerId: req.user.id,
      conflictId,
      strategy: body.strategy,
      mergedState: body.mergedState as ClientStatePayload | undefined,
    });

    const io = getSocketServer();
    if (io) {
      const wsId = conflict.workspaceId.toString();
      io.to(`workspace:${wsId}`).emit("workspace:state_updated", {
        workspaceId: wsId,
        state,
        sourceDeviceId: "conflict-resolver",
        sourceTabId: null,
        outcome: "applied",
      });
      io.to(`user:${req.user.id}`).emit("sync:conflict_resolved", {
        conflictId,
        workspaceId: wsId,
      });
      emitWorkspacesUpdated(req.user.id, "updated", wsId);
    }

    res.status(200).json({
      success: true,
      conflict: {
        ...conflict.toObject(),
        id: conflict._id.toString(),
      },
      state,
    });
  } catch (error) {
    next(error);
  }
}
