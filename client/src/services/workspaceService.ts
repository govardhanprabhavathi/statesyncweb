import { apiRequest } from "@/lib/api";
import type {
  ConflictRecordItem,
  DeviceRecord,
  RecoverableSession,
  StateHistoryItem,
  SyncOperationItem,
  WidgetItem,
  WorkspaceStateRecord,
  WorkspaceSummary,
  WorkspaceTemplate,
  WorkspaceUiState,
} from "@/types/workspace";

export const workspaceService = {
  listWorkspaces(): Promise<{ success: boolean; workspaces: WorkspaceSummary[] }> {
    return apiRequest("/workspaces", { method: "GET", cache: "no-store" });
  },

  createWorkspace(input: {
    name: string;
    description?: string;
    template?: WorkspaceTemplate;
  }): Promise<{
    success: boolean;
    workspace: WorkspaceSummary;
    state: WorkspaceStateRecord;
  }> {
    return apiRequest("/workspaces", { method: "POST", body: input });
  },

  getWorkspace(id: string): Promise<{
    success: boolean;
    workspace: WorkspaceSummary;
    state: WorkspaceStateRecord;
    openConflicts: ConflictRecordItem[];
  }> {
    return apiRequest(`/workspaces/${id}`, { method: "GET", cache: "no-store" });
  },

  updateWorkspace(
    id: string,
    input: { name?: string; description?: string }
  ): Promise<{ success: boolean; workspace: WorkspaceSummary }> {
    return apiRequest(`/workspaces/${id}`, { method: "PATCH", body: input });
  },

  deleteWorkspace(id: string): Promise<{ success: boolean; message: string }> {
    return apiRequest(`/workspaces/${id}`, { method: "DELETE" });
  },

  saveWorkspaceState(
    id: string,
    input: {
      widgets: WidgetItem[];
      uiState: WorkspaceUiState;
      deviceId?: string;
      deviceName?: string;
      sourceTabId?: string;
    }
  ): Promise<{ success: boolean; state: WorkspaceStateRecord }> {
    return apiRequest(`/workspaces/${id}/state`, { method: "PUT", body: input });
  },

  pushSyncOperation(input: {
    operationId: string;
    workspaceId: string;
    deviceId: string;
    deviceName: string;
    sourceTabId?: string;
    liveSeq?: number;
    baseRevision: number;
    clientState: { widgets: WidgetItem[]; uiState: WorkspaceUiState };
    changedKeys: string[];
  }): Promise<{
    success: boolean;
    outcome: "applied" | "auto_merged" | "duplicate";
    state: WorkspaceStateRecord;
    autoMergedFields: string[];
  }> {
    return apiRequest("/sync/operations", { method: "POST", body: input });
  },

  replayOperations(
    operations: Array<{
      operationId: string;
      workspaceId: string;
      deviceId: string;
      deviceName: string;
      sourceTabId?: string;
      liveSeq?: number;
      baseRevision: number;
      clientState: { widgets: WidgetItem[]; uiState: WorkspaceUiState };
      changedKeys: string[];
    }>
  ): Promise<{
    success: boolean;
    replayedCount: number;
    results: Array<{
      operationId: string;
      workspaceId: string;
      outcome: string;
      revision?: number;
    }>;
  }> {
    return apiRequest("/sync/replay", {
      method: "POST",
      body: { operations },
    });
  },

  listDevices(): Promise<{ success: boolean; devices: DeviceRecord[] }> {
    return apiRequest("/devices", { method: "GET", cache: "no-store" });
  },

  registerDevice(input: {
    deviceKey: string;
    name: string;
    platform: string;
    activeWorkspaceId?: string | null;
  }): Promise<{ success: boolean; device: DeviceRecord }> {
    return apiRequest("/devices/register", { method: "POST", body: input });
  },

  deleteDevice(deviceId: string): Promise<{ success: boolean; message: string }> {
    return apiRequest(`/devices/${deviceId}`, { method: "DELETE" });
  },

  listGlobalHistory(workspaceId?: string): Promise<{
    success: boolean;
    snapshots: StateHistoryItem[];
    operations: SyncOperationItem[];
  }> {
    const query = workspaceId
      ? `?workspaceId=${encodeURIComponent(workspaceId)}`
      : "";
    return apiRequest(`/history${query}`, { method: "GET", cache: "no-store" });
  },

  listWorkspaceHistory(workspaceId: string): Promise<{
    success: boolean;
    snapshots: StateHistoryItem[];
    operations: SyncOperationItem[];
  }> {
    return apiRequest(`/workspaces/${workspaceId}/history`, {
      method: "GET",
      cache: "no-store",
    });
  },

  createSnapshot(
    workspaceId: string,
    input: { label?: string; deviceId?: string; deviceName?: string }
  ): Promise<{ success: boolean; snapshot: StateHistoryItem }> {
    return apiRequest(`/workspaces/${workspaceId}/snapshots`, {
      method: "POST",
      body: input,
    });
  },

  restoreSnapshot(
    workspaceId: string,
    historyId: string
  ): Promise<{ success: boolean; state: WorkspaceStateRecord; message: string }> {
    return apiRequest(`/workspaces/${workspaceId}/restore/${historyId}`, {
      method: "POST",
    });
  },

  getRecoverableSessions(): Promise<{
    success: boolean;
    sessions: RecoverableSession[];
  }> {
    return apiRequest("/recovery/sessions", { method: "GET", cache: "no-store" });
  },

  markSessionInterrupted(input: {
    workspaceId: string;
    interrupted: boolean;
    deviceId?: string;
    deviceName?: string;
  }): Promise<{ success: boolean }> {
    return apiRequest("/recovery/mark-interrupted", {
      method: "POST",
      body: input,
    });
  },

  listConflicts(status?: "open" | "resolved"): Promise<{
    success: boolean;
    conflicts: ConflictRecordItem[];
  }> {
    const query = status ? `?status=${status}` : "";
    return apiRequest(`/conflicts${query}`, { method: "GET", cache: "no-store" });
  },

  resolveConflict(
    conflictId: string,
    input: {
      strategy: "keep_local" | "keep_server" | "field_merge";
      mergedState?: { widgets: WidgetItem[]; uiState: WorkspaceUiState };
    }
  ): Promise<{
    success: boolean;
    conflict: ConflictRecordItem;
    state: WorkspaceStateRecord;
  }> {
    return apiRequest(`/conflicts/${conflictId}/resolve`, {
      method: "POST",
      body: input,
    });
  },
};
