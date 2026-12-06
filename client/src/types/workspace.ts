export type WidgetType =
  | "text"
  | "bar"
  | "line"
  | "pie"
  | "table"
  | "calculator"
  | "task";

export type WorkflowStage = "draft" | "building" | "review" | "ready";
export type EditorTab = "canvas" | "preview" | "data" | "history";
export type WorkspaceTemplate = "blank" | "analytics" | "operations";

export interface WidgetItem {
  id: string;
  type: WidgetType;
  title: string;
  colSpan: 1 | 2 | 3;
  height: "sm" | "md" | "lg";
  order: number;
  config: Record<string, unknown>;
  updatedAt: string;
}

export interface WorkspaceUiState {
  activeTab: EditorTab;
  selectedWidgetId: string | null;
  scrollY: number;
  openPanels: {
    palette: boolean;
    inspector: boolean;
    activity: boolean;
  };
  workflowStage: WorkflowStage;
  unsavedInputs: Record<string, unknown>;
}

export interface WorkspaceSessionMeta {
  lastDeviceId: string | null;
  lastDeviceName: string | null;
  isDirty: boolean;
  interrupted: boolean;
  lastCapturedAt: string;
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  description: string;
  template: WorkspaceTemplate;
  currentRevision: number;
  revision?: number;
  widgetCount: number;
  workflowStage?: WorkflowStage;
  activeTab?: EditorTab;
  openConflictCount?: number;
  sessionMeta?: WorkspaceSessionMeta | null;
  lastOpenedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceStateRecord {
  workspaceId: string;
  ownerId: string;
  revision: number;
  widgets: WidgetItem[];
  uiState: WorkspaceUiState;
  sessionMeta: WorkspaceSessionMeta;
  updatedAt?: string;
}

export interface DeviceRecord {
  id: string;
  deviceKey: string;
  name: string;
  platform: string;
  userAgent: string;
  status: "online" | "offline";
  activeWorkspaceId?: { _id: string; name: string } | string | null;
  lastSeenAt: string;
}

export interface StateHistoryItem {
  id: string;
  workspaceId: { _id: string; name: string } | string;
  revision: number;
  snapshotType: "auto" | "manual" | "recovery" | "conflict_backup" | "merge";
  label: string;
  deviceId?: string | null;
  deviceName?: string | null;
  statePayload: {
    widgets: WidgetItem[];
    uiState: WorkspaceUiState;
  };
  createdAt: string;
}

export interface SyncOperationItem {
  id: string;
  operationId: string;
  workspaceId: { _id: string; name: string } | string;
  deviceId: string;
  baseRevision: number;
  resultingRevision: number;
  opType:
    | "PATCH_STATE"
    | "REPLACE_STATE"
    | "RESTORE_SNAPSHOT"
    | "RESOLVE_CONFLICT";
  changedKeys: string[];
  status: "applied" | "auto_merged" | "conflict" | "duplicate_ignored";
  createdAt: string;
}

export interface ConflictRecordItem {
  id: string;
  workspaceId: { _id: string; name: string } | string;
  deviceId: string;
  deviceName: string;
  baseRevision: number;
  serverRevision: number;
  conflictingFields: string[];
  autoMergedFields: string[];
  localState: {
    widgets: WidgetItem[];
    uiState: WorkspaceUiState;
  };
  serverState: {
    widgets: WidgetItem[];
    uiState: WorkspaceUiState;
  };
  status: "open" | "resolved";
  resolutionStrategy: "keep_local" | "keep_server" | "field_merge" | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface RecoverableSession {
  workspaceId: string;
  workspaceName: string;
  revision: number;
  widgetCount: number;
  workflowStage: WorkflowStage;
  activeTab: EditorTab;
  scrollY: number;
  unsavedInputCount: number;
  sessionMeta: WorkspaceSessionMeta | null;
  snapshotCount: number;
  lastOpenedAt: string;
}

export type SyncStatus =
  | "synced"
  | "capturing"
  | "syncing"
  | "queued"
  | "offline"
  | "conflict"
  | "error";
