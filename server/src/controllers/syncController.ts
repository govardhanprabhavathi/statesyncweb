import { NextFunction, Request, Response } from "express";
import { z } from "zod";
import {
  applySyncOperation,
  ClientStatePayload,
} from "../services/syncService";
import { emitWorkspacesUpdated, getSocketServer } from "../sockets/ioRegistry";
import { ApiError } from "../utils/ApiError";

const statePayloadSchema = z.object({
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
});

const singleOpSchema = z.object({
  operationId: z.string().trim().min(4).max(160),
  workspaceId: z.string().trim().min(1),
  deviceId: z.string().trim().min(1),
  deviceName: z.string().trim().max(120).optional().default("Web Browser"),
  baseRevision: z.number().int().min(0),
  clientState: statePayloadSchema,
  changedKeys: z.array(z.string()).optional().default([]),
  sourceTabId: z.string().trim().max(160).optional(),
  liveSeq: z.number().int().min(0).optional(),
});

const replaySchema = z.object({
  operations: z.array(singleOpSchema).min(1).max(100),
});

export async function pushSyncOperation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const data = singleOpSchema.parse(req.body);

    const result = await applySyncOperation({
      ownerId: req.user.id,
      workspaceId: data.workspaceId,
      operationId: data.operationId,
      deviceId: data.deviceId,
      deviceName: data.deviceName,
      baseRevision: data.baseRevision,
      clientState: data.clientState as ClientStatePayload,
      changedKeys: data.changedKeys,
    });

    const io = getSocketServer();

    if (result.outcome === "conflict") {
      if (io) {
        io.to(`user:${req.user.id}`).emit("sync:conflict", {
          workspaceId: data.workspaceId,
          conflict: result.conflict,
        });
      }
      res.status(409).json({
        success: false,
        outcome: "conflict",
        error: {
          code: "SYNC_CONFLICT",
          message: "Concurrent modification conflict detected",
        },
        conflict: result.conflict,
        serverState: result.serverState,
      });
      return;
    }

    if (io && result.outcome !== "duplicate") {
      io.to(`workspace:${data.workspaceId}`).emit("workspace:state_updated", {
        workspaceId: data.workspaceId,
        state: result.state,
        sourceDeviceId: data.deviceId,
        sourceTabId: data.sourceTabId ?? null,
        operationId: data.operationId,
        liveSeq: data.liveSeq ?? null,
        outcome: result.outcome,
        autoMergedFields: result.autoMergedFields,
      });
      emitWorkspacesUpdated(req.user.id, "updated", data.workspaceId);
    }

    res.status(200).json({
      success: true,
      outcome: result.outcome,
      state: result.state,
      autoMergedFields:
        result.outcome === "duplicate" ? [] : result.autoMergedFields,
    });
  } catch (error) {
    next(error);
  }
}

export async function replaySyncOperations(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) throw ApiError.unauthorized();
    const { operations } = replaySchema.parse(req.body);
    const io = getSocketServer();

    const results: Array<{
      operationId: string;
      workspaceId: string;
      outcome: string;
      revision?: number;
      conflictId?: string;
    }> = [];

    for (const op of operations) {
      const result = await applySyncOperation({
        ownerId: req.user.id,
        workspaceId: op.workspaceId,
        operationId: op.operationId,
        deviceId: op.deviceId,
        deviceName: op.deviceName,
        baseRevision: op.baseRevision,
        clientState: op.clientState as ClientStatePayload,
        changedKeys: op.changedKeys,
      });

      if (result.outcome === "conflict") {
        if (io) {
          io.to(`user:${req.user.id}`).emit("sync:conflict", {
            workspaceId: op.workspaceId,
            conflict: result.conflict,
          });
        }
        results.push({
          operationId: op.operationId,
          workspaceId: op.workspaceId,
          outcome: "conflict",
          conflictId: result.conflict._id.toString(),
        });
        res.status(409).json({
          success: false,
          outcome: "conflict",
          results,
          conflict: result.conflict,
          serverState: result.serverState,
        });
        return;
      }

      if (io && result.outcome !== "duplicate") {
        io.to(`workspace:${op.workspaceId}`).emit("workspace:state_updated", {
          workspaceId: op.workspaceId,
          state: result.state,
          sourceDeviceId: op.deviceId,
          sourceTabId: op.sourceTabId ?? null,
          operationId: op.operationId,
          liveSeq: op.liveSeq ?? null,
          outcome: result.outcome,
        });
        emitWorkspacesUpdated(req.user.id, "updated", op.workspaceId);
      }

      results.push({
        operationId: op.operationId,
        workspaceId: op.workspaceId,
        outcome: result.outcome,
        revision: result.state.revision,
      });
    }

    res.status(200).json({
      success: true,
      replayedCount: results.length,
      results,
    });
  } catch (error) {
    next(error);
  }
}
