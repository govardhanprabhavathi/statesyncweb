import mongoose from "mongoose";
import { ConflictRecord, ConflictResolutionStrategy, IConflictRecord } from "../models/ConflictRecord";
import { StateHistory } from "../models/StateHistory";
import { SyncOperation, SyncOperationType } from "../models/SyncOperation";
import { Workspace } from "../models/Workspace";
import {
  IWorkspaceState,
  WidgetItem,
  WorkspaceState,
  WorkspaceUiState,
} from "../models/WorkspaceState";
import { ApiError } from "../utils/ApiError";

const SENSITIVE_KEY_PATTERN = /(password|secret|token|apikey|api_key|credential|auth)/i;

export function sanitizeUnsavedInputs(
  inputs: Record<string, unknown> | undefined
): Record<string, unknown> {
  if (!inputs || typeof inputs !== "object") return {};
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(inputs)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) continue;
    cleaned[key] = value;
  }
  return cleaned;
}

export interface ClientStatePayload {
  widgets: WidgetItem[];
  uiState: WorkspaceUiState;
}

export interface SyncPushParams {
  ownerId: string;
  workspaceId: string;
  operationId: string;
  deviceId: string;
  deviceName: string;
  baseRevision: number;
  clientState: ClientStatePayload;
  changedKeys: string[];
  opType?: SyncOperationType;
}

export type SyncPushResult =
  | {
      outcome: "duplicate";
      state: IWorkspaceState;
    }
  | {
      outcome: "applied" | "auto_merged";
      state: IWorkspaceState;
      autoMergedFields: string[];
    }
  | {
      outcome: "conflict";
      conflict: IConflictRecord;
      serverState: IWorkspaceState;
    };

function sanitizeStatePayload(payload: ClientStatePayload): ClientStatePayload {
  return {
    widgets: Array.isArray(payload.widgets) ? payload.widgets : [],
    uiState: {
      activeTab: payload.uiState?.activeTab ?? "canvas",
      selectedWidgetId: payload.uiState?.selectedWidgetId ?? null,
      scrollY: Math.max(0, Number(payload.uiState?.scrollY ?? 0)),
      openPanels: {
        palette: Boolean(payload.uiState?.openPanels?.palette ?? true),
        inspector: Boolean(payload.uiState?.openPanels?.inspector ?? true),
        activity: Boolean(payload.uiState?.openPanels?.activity ?? false),
      },
      workflowStage: payload.uiState?.workflowStage ?? "building",
      unsavedInputs: sanitizeUnsavedInputs(payload.uiState?.unsavedInputs),
    },
  };
}

function mergeNonOverlappingStates(
  serverState: ClientStatePayload,
  clientState: ClientStatePayload,
  clientChangedKeys: string[]
): ClientStatePayload {
  const widgetMap = new Map<string, WidgetItem>(
    serverState.widgets.map((w) => [w.id, w])
  );
  const clientWidgetMap = new Map<string, WidgetItem>(
    clientState.widgets.map((w) => [w.id, w])
  );

  for (const key of clientChangedKeys) {
    if (key.startsWith("widget:")) {
      const widgetId = key.slice("widget:".length);
      const updated = clientWidgetMap.get(widgetId);
      if (updated) {
        widgetMap.set(widgetId, updated);
      } else {
        widgetMap.delete(widgetId);
      }
    }
  }

  const mergedWidgets = Array.from(widgetMap.values()).sort(
    (a, b) => a.order - b.order
  );

  const mergedUi: WorkspaceUiState = {
    ...serverState.uiState,
    openPanels: { ...serverState.uiState.openPanels },
    unsavedInputs: { ...serverState.uiState.unsavedInputs },
  };

  for (const key of clientChangedKeys) {
    if (key === "ui.activeTab") mergedUi.activeTab = clientState.uiState.activeTab;
    if (key === "ui.selectedWidgetId")
      mergedUi.selectedWidgetId = clientState.uiState.selectedWidgetId;
    if (key === "ui.scrollY") mergedUi.scrollY = clientState.uiState.scrollY;
    if (key === "ui.openPanels")
      mergedUi.openPanels = { ...clientState.uiState.openPanels };
    if (key === "ui.workflowStage")
      mergedUi.workflowStage = clientState.uiState.workflowStage;
    if (key.startsWith("ui.unsavedInputs.")) {
      const inputKey = key.slice("ui.unsavedInputs.".length);
      if (inputKey in clientState.uiState.unsavedInputs) {
        mergedUi.unsavedInputs[inputKey] =
          clientState.uiState.unsavedInputs[inputKey];
      } else {
        delete mergedUi.unsavedInputs[inputKey];
      }
    }
  }

  return {
    widgets: mergedWidgets,
    uiState: mergedUi,
  };
}

function isConflictingKey(key: string): boolean {
  // Ephemeral scroll/panel toggles shouldn't block work; widget edits, workflow stage, and drafts are conflict-checked
  return (
    key.startsWith("widget:") ||
    key === "widgets.order" ||
    key === "ui.workflowStage" ||
    key.startsWith("ui.unsavedInputs.")
  );
}

export async function applySyncOperation(
  params: SyncPushParams
): Promise<SyncPushResult> {
  if (!mongoose.Types.ObjectId.isValid(params.workspaceId)) {
    throw ApiError.badRequest("Invalid workspace ID");
  }

  const workspace = await Workspace.findOne({
    _id: params.workspaceId,
    ownerId: params.ownerId,
  });
  if (!workspace) {
    throw ApiError.notFound("Workspace not found");
  }

  const state = await WorkspaceState.findOne({
    workspaceId: workspace._id,
    ownerId: params.ownerId,
  });
  if (!state) {
    throw ApiError.notFound("Workspace state not found");
  }

  // Idempotency check for operation replay
  const existingOp = await SyncOperation.findOne({
    operationId: params.operationId,
    ownerId: params.ownerId,
  });
  if (existingOp) {
    return { outcome: "duplicate", state };
  }

  const cleanClient = sanitizeStatePayload(params.clientState);
  const changedKeys = Array.isArray(params.changedKeys) ? params.changedKeys : [];

  // Fast-forward: client is up to date with server revision
  if (params.baseRevision >= state.revision) {
    const nextRevision = state.revision + 1;
    state.revision = nextRevision;
    state.widgets = cleanClient.widgets;
    state.uiState = cleanClient.uiState;
    state.sessionMeta = {
      lastDeviceId: params.deviceId,
      lastDeviceName: params.deviceName,
      isDirty: false,
      interrupted: false,
      lastCapturedAt: new Date(),
    };
    await state.save();

    workspace.currentRevision = nextRevision;
    workspace.widgetCount = cleanClient.widgets.length;
    workspace.lastOpenedAt = new Date();
    workspace.lastModifiedByDeviceId = params.deviceId;
    await workspace.save();

    await SyncOperation.create({
      operationId: params.operationId,
      workspaceId: workspace._id,
      ownerId: params.ownerId,
      deviceId: params.deviceId,
      baseRevision: params.baseRevision,
      resultingRevision: nextRevision,
      opType: params.opType ?? "PATCH_STATE",
      changedKeys,
      payload: { widgetCount: cleanClient.widgets.length },
      status: "applied",
    });

    if (nextRevision % 5 === 0 || nextRevision === 2) {
      await StateHistory.create({
        workspaceId: workspace._id,
        ownerId: params.ownerId,
        revision: nextRevision,
        snapshotType: "auto",
        label: `Auto checkpoint (rev ${nextRevision})`,
        deviceId: params.deviceId,
        deviceName: params.deviceName,
        statePayload: {
          widgets: cleanClient.widgets,
          uiState: cleanClient.uiState,
        },
      });
    }

    return {
      outcome: "applied",
      state,
      autoMergedFields: [],
    };
  }

  // Concurrent modification: compare changed keys since baseRevision
  const interveningOps = await SyncOperation.find({
    workspaceId: workspace._id,
    ownerId: params.ownerId,
    resultingRevision: { $gt: params.baseRevision },
    status: { $in: ["applied", "auto_merged"] },
  }).lean();

  const serverChangedKeySet = new Set<string>();
  for (const op of interveningOps) {
    for (const key of op.changedKeys ?? []) {
      serverChangedKeySet.add(key);
    }
  }

  const overlappingConflicts = changedKeys.filter(
    (key) => isConflictingKey(key) && serverChangedKeySet.has(key)
  );

  // If no substantive field conflicts, auto-merge safely
  if (overlappingConflicts.length === 0 && changedKeys.length > 0) {
    const serverSnapshot: ClientStatePayload = {
      widgets: state.widgets,
      uiState: state.uiState,
    };
    const merged = mergeNonOverlappingStates(
      serverSnapshot,
      cleanClient,
      changedKeys
    );

    const nextRevision = state.revision + 1;
    state.revision = nextRevision;
    state.widgets = merged.widgets;
    state.uiState = merged.uiState;
    state.sessionMeta = {
      lastDeviceId: params.deviceId,
      lastDeviceName: params.deviceName,
      isDirty: false,
      interrupted: false,
      lastCapturedAt: new Date(),
    };
    await state.save();

    workspace.currentRevision = nextRevision;
    workspace.widgetCount = merged.widgets.length;
    workspace.lastModifiedByDeviceId = params.deviceId;
    await workspace.save();

    await SyncOperation.create({
      operationId: params.operationId,
      workspaceId: workspace._id,
      ownerId: params.ownerId,
      deviceId: params.deviceId,
      baseRevision: params.baseRevision,
      resultingRevision: nextRevision,
      opType: params.opType ?? "PATCH_STATE",
      changedKeys,
      payload: { autoMerged: true },
      status: "auto_merged",
    });

    await StateHistory.create({
      workspaceId: workspace._id,
      ownerId: params.ownerId,
      revision: nextRevision,
      snapshotType: "merge",
      label: `Auto-merged concurrent changes (rev ${nextRevision})`,
      deviceId: params.deviceId,
      deviceName: params.deviceName,
      statePayload: merged,
    });

    return {
      outcome: "auto_merged",
      state,
      autoMergedFields: changedKeys,
    };
  }

  // True conflict: preserve both versions and create ConflictRecord
  const conflictingFields =
    overlappingConflicts.length > 0
      ? overlappingConflicts
      : ["workspace.state"];

  await StateHistory.create({
    workspaceId: workspace._id,
    ownerId: params.ownerId,
    revision: state.revision,
    snapshotType: "conflict_backup",
    label: `Conflict backup before device ${params.deviceName}`,
    deviceId: params.deviceId,
    deviceName: params.deviceName,
    statePayload: {
      widgets: cleanClient.widgets,
      uiState: cleanClient.uiState,
    },
  });

  const conflict = await ConflictRecord.create({
    workspaceId: workspace._id,
    ownerId: params.ownerId,
    deviceId: params.deviceId,
    deviceName: params.deviceName,
    baseRevision: params.baseRevision,
    serverRevision: state.revision,
    conflictingFields,
    autoMergedFields: changedKeys.filter(
      (k) => !conflictingFields.includes(k)
    ),
    localState: cleanClient,
    serverState: {
      widgets: state.widgets,
      uiState: state.uiState,
    },
    status: "open",
  });

  await SyncOperation.create({
    operationId: params.operationId,
    workspaceId: workspace._id,
    ownerId: params.ownerId,
    deviceId: params.deviceId,
    baseRevision: params.baseRevision,
    resultingRevision: state.revision,
    opType: params.opType ?? "PATCH_STATE",
    changedKeys,
    payload: { conflictId: conflict._id.toString() },
    status: "conflict",
  });

  return {
    outcome: "conflict",
    conflict,
    serverState: state,
  };
}

export async function resolveWorkspaceConflict(params: {
  ownerId: string;
  conflictId: string;
  strategy: ConflictResolutionStrategy;
  mergedState?: ClientStatePayload;
}): Promise<{ conflict: IConflictRecord; state: IWorkspaceState }> {
  if (!mongoose.Types.ObjectId.isValid(params.conflictId)) {
    throw ApiError.badRequest("Invalid conflict ID");
  }

  const conflict = await ConflictRecord.findOne({
    _id: params.conflictId,
    ownerId: params.ownerId,
  });
  if (!conflict) {
    throw ApiError.notFound("Conflict record not found");
  }
  if (conflict.status === "resolved") {
    throw ApiError.conflict("Conflict has already been resolved");
  }

  const state = await WorkspaceState.findOne({
    workspaceId: conflict.workspaceId,
    ownerId: params.ownerId,
  });
  const workspace = await Workspace.findOne({
    _id: conflict.workspaceId,
    ownerId: params.ownerId,
  });

  if (!state || !workspace) {
    throw ApiError.notFound("Associated workspace not found");
  }

  let winningState: ClientStatePayload;
  if (params.strategy === "keep_local") {
    winningState = sanitizeStatePayload(conflict.localState);
  } else if (params.strategy === "keep_server") {
    winningState = sanitizeStatePayload(conflict.serverState);
  } else {
    if (!params.mergedState) {
      throw ApiError.badRequest(
        "mergedState is required for field_merge resolution"
      );
    }
    winningState = sanitizeStatePayload(params.mergedState);
  }

  const nextRevision = state.revision + 1;
  state.revision = nextRevision;
  state.widgets = winningState.widgets;
  state.uiState = winningState.uiState;
  state.sessionMeta = {
    lastDeviceId: conflict.deviceId,
    lastDeviceName: conflict.deviceName,
    isDirty: false,
    interrupted: false,
    lastCapturedAt: new Date(),
  };
  await state.save();

  workspace.currentRevision = nextRevision;
  workspace.widgetCount = winningState.widgets.length;
  await workspace.save();

  conflict.status = "resolved";
  conflict.resolutionStrategy = params.strategy;
  conflict.resolvedAt = new Date();
  await conflict.save();

  await StateHistory.create({
    workspaceId: workspace._id,
    ownerId: params.ownerId,
    revision: nextRevision,
    snapshotType: "merge",
    label: `Conflict resolved (${params.strategy}) at rev ${nextRevision}`,
    deviceId: conflict.deviceId,
    deviceName: conflict.deviceName,
    statePayload: winningState,
  });

  await SyncOperation.create({
    operationId: `resolve-${conflict._id.toString()}-${Date.now()}`,
    workspaceId: workspace._id,
    ownerId: params.ownerId,
    deviceId: conflict.deviceId,
    baseRevision: conflict.serverRevision,
    resultingRevision: nextRevision,
    opType: "RESOLVE_CONFLICT",
    changedKeys: conflict.conflictingFields,
    payload: { strategy: params.strategy, conflictId: conflict._id.toString() },
    status: "applied",
  });

  return { conflict, state };
}
