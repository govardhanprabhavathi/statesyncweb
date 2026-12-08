import { create } from "zustand";
import type {
  ConflictRecordItem,
  DeviceRecord,
  EditorTab,
  SyncStatus,
  WidgetItem,
  WidgetType,
  WorkflowStage,
  WorkspaceUiState,
} from "@/types/workspace";

interface HistorySnapshot {
  widgets: WidgetItem[];
  uiState: WorkspaceUiState;
}

const MAX_UNDO_HISTORY = 40;

const DEFAULT_UI_STATE: WorkspaceUiState = {
  activeTab: "canvas",
  selectedWidgetId: null,
  scrollY: 0,
  openPanels: {
    palette: true,
    inspector: true,
    activity: false,
  },
  workflowStage: "building",
  unsavedInputs: {},
};

export function createDefaultWidget(type: WidgetType, order: number): WidgetItem {
  const id = `w-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const updatedAt = new Date().toISOString();

  switch (type) {
    case "text":
      return {
        id,
        type,
        title: "Workspace Note",
        colSpan: 1,
        height: "sm",
        order,
        updatedAt,
        config: {
          content: "Capture key observations, decisions, or handoff notes here.",
        },
      };
    case "bar":
      return {
        id,
        type,
        title: "Bar Chart",
        colSpan: 2,
        height: "md",
        order,
        updatedAt,
        config: {
          xKey: "label",
          seriesKey: "value",
          secondaryKey: "goal",
          color: "#3b82f6",
          secondaryColor: "#10b981",
          data: [
            { label: "Q1", value: 40, goal: 35 },
            { label: "Q2", value: 55, goal: 45 },
            { label: "Q3", value: 62, goal: 52 },
            { label: "Q4", value: 78, goal: 65 },
          ],
        },
      };
    case "line":
      return {
        id,
        type,
        title: "Line Trend",
        colSpan: 2,
        height: "md",
        order,
        updatedAt,
        config: {
          xKey: "label",
          seriesKey: "value",
          color: "#3b82f6",
          smooth: true,
          data: [
            { label: "Mon", value: 24 },
            { label: "Tue", value: 36 },
            { label: "Wed", value: 31 },
            { label: "Thu", value: 49 },
            { label: "Fri", value: 58 },
          ],
        },
      };
    case "pie":
      return {
        id,
        type,
        title: "Distribution Breakdown",
        colSpan: 1,
        height: "md",
        order,
        updatedAt,
        config: {
          donut: true,
          data: [
            { name: "Active", value: 54, color: "#3b82f6" },
            { name: "Queued", value: 28, color: "#f59e0b" },
            { name: "Archived", value: 18, color: "#64748b" },
          ],
        },
      };
    case "table":
      return {
        id,
        type,
        title: "Operations Table",
        colSpan: 2,
        height: "md",
        order,
        updatedAt,
        config: {
          columns: ["Item", "Owner", "Status"],
          rows: [
            ["Sync Engine", "Platform", "Active"],
            ["IndexedDB Cache", "Client", "Verified"],
            ["Recovery Snapshot", "Atlas", "Ready"],
          ],
        },
      };
    case "calculator":
      return {
        id,
        type,
        title: "Quick Calculator",
        colSpan: 1,
        height: "sm",
        order,
        updatedAt,
        config: {
          expression: "2500 * 1.18",
          result: "2950",
          history: ["2500 * 1.18 = 2950"],
        },
      };
    case "task":
      return {
        id,
        type,
        title: "Workflow Checklist",
        colSpan: 1,
        height: "md",
        order,
        updatedAt,
        config: {
          tasks: [
            { id: `t-${Date.now()}-1`, text: "Configure widget metrics", done: false },
            { id: `t-${Date.now()}-2`, text: "Verify cross-device sync", done: false },
          ],
        },
      };
  }
}

interface WorkspaceStoreState {
  workspaceId: string | null;
  ownerId: string | null;
  workspaceName: string;
  revision: number;
  widgets: WidgetItem[];
  uiState: WorkspaceUiState;
  past: HistorySnapshot[];
  future: HistorySnapshot[];
  dirty: boolean;
  localMutationSeq: number;
  pendingChangedKeys: string[];
  inFlightOps: Record<string, { mutationSeq: number; changedKeys: string[] }>;
  syncStatus: SyncStatus;
  isOnline: boolean;
  pendingQueueCount: number;
  lastSyncedAt: string | null;
  recoveredFromLocal: boolean;
  activeConflict: ConflictRecordItem | null;
  devices: DeviceRecord[];

  loadWorkspace: (params: {
    workspaceId: string;
    ownerId: string;
    workspaceName: string;
    revision: number;
    widgets: WidgetItem[];
    uiState: WorkspaceUiState;
    recoveredFromLocal?: boolean;
    activeConflict?: ConflictRecordItem | null;
  }) => void;
  addWidget: (type: WidgetType) => void;
  updateWidget: (
    widgetId: string,
    patch: Partial<Pick<WidgetItem, "title" | "colSpan" | "height" | "config">>
  ) => void;
  removeWidget: (widgetId: string) => void;
  reorderWidgets: (activeId: string, overId: string) => void;
  setActiveTab: (tab: EditorTab) => void;
  selectWidget: (widgetId: string | null) => void;
  setScrollY: (scrollY: number) => void;
  togglePanel: (panel: keyof WorkspaceUiState["openPanels"]) => void;
  setWorkflowStage: (stage: WorkflowStage) => void;
  setUnsavedInput: (key: string, value: unknown) => void;
  undo: () => void;
  redo: () => void;
  beginSyncOp: (operationId: string) => { mutationSeq: number; changedKeys: string[] };
  finishSyncOp: (
    operationId: string,
    result: {
      revision: number;
      widgets?: WidgetItem[];
      uiState?: WorkspaceUiState;
    } | null
  ) => void;
  setRevisionOnly: (revision: number) => void;
  markSynced: (revision: number, syncedMutationSeq?: number) => void;
  applyRemoteState: (
    params: {
      revision: number;
      widgets: WidgetItem[];
      uiState: WorkspaceUiState;
    },
    options?: {
      preserveViewState?: boolean;
      advanceRevisionOnlyWhenDirty?: boolean;
    }
  ) => void;
  applyLivePatch: (params: {
    widgets: WidgetItem[];
    uiState: WorkspaceUiState;
    changedKeys: string[];
  }) => void;
  setSyncStatus: (status: SyncStatus) => void;
  setOnline: (online: boolean) => void;
  setPendingQueueCount: (count: number) => void;
  setActiveConflict: (conflict: ConflictRecordItem | null) => void;
  setDevices: (devices: DeviceRecord[]) => void;
  clearChangedKeys: () => void;
  reset: () => void;
}

function appendChangedKeys(existing: string[], additions: string[]): string[] {
  const set = new Set(existing);
  for (const key of additions) set.add(key);
  return Array.from(set);
}

function getProtectedKeys(
  pendingChangedKeys: string[],
  inFlightOps: Record<string, { mutationSeq: number; changedKeys: string[] }>
): Set<string> {
  const keys = new Set<string>(pendingChangedKeys);
  for (const op of Object.values(inFlightOps)) {
    for (const k of op.changedKeys) keys.add(k);
  }
  return keys;
}

function mergeIncomingPreservingProtected(
  state: WorkspaceStoreState,
  sortedRemoteWidgets: WidgetItem[],
  remoteUiState: WorkspaceUiState | undefined,
  protectedKeys: Set<string>
): { widgets: WidgetItem[]; uiState: WorkspaceUiState } {
  const dirtyWidgetIds = new Set<string>();
  for (const k of protectedKeys) {
    if (k.startsWith("widget:")) {
      dirtyWidgetIds.add(k.slice("widget:".length));
    }
  }
  const dirtyOrder =
    protectedKeys.has("widgets.order") || protectedKeys.has("workspace.state");
  const fullLocalProtect = protectedKeys.has("workspace.state");

  const localWidgetMap = new Map(state.widgets.map((w) => [w.id, w]));
  const remoteWidgetMap = new Map(sortedRemoteWidgets.map((w) => [w.id, w]));

  let mergedWidgets: WidgetItem[];
  if (fullLocalProtect) {
    mergedWidgets = state.widgets;
  } else if (dirtyOrder) {
    mergedWidgets = state.widgets.map((w) =>
      dirtyWidgetIds.has(w.id) ? w : (remoteWidgetMap.get(w.id) ?? w)
    );
    for (const rw of sortedRemoteWidgets) {
      if (!localWidgetMap.has(rw.id) && !dirtyWidgetIds.has(rw.id)) {
        mergedWidgets.push(rw);
      }
    }
  } else {
    mergedWidgets = sortedRemoteWidgets
      .filter((rw) => !dirtyWidgetIds.has(rw.id) || localWidgetMap.has(rw.id))
      .map((rw) =>
        dirtyWidgetIds.has(rw.id) ? (localWidgetMap.get(rw.id) ?? rw) : rw
      );
    for (const lw of state.widgets) {
      if (dirtyWidgetIds.has(lw.id) && !remoteWidgetMap.has(lw.id)) {
        mergedWidgets.push(lw);
      }
    }
    mergedWidgets = mergedWidgets.sort((a, b) => a.order - b.order);
  }

  const mergedUnsaved: Record<string, unknown> = {
    ...(remoteUiState?.unsavedInputs ?? {}),
  };
  for (const key of protectedKeys) {
    if (key === "workspace.state") {
      Object.assign(mergedUnsaved, state.uiState.unsavedInputs);
      break;
    }
    if (key.startsWith("ui.unsavedInputs.")) {
      const inputKey = key.slice("ui.unsavedInputs.".length);
      if (inputKey in state.uiState.unsavedInputs) {
        mergedUnsaved[inputKey] = state.uiState.unsavedInputs[inputKey];
      } else {
        delete mergedUnsaved[inputKey];
      }
    }
  }

  const workflowDirty =
    fullLocalProtect || protectedKeys.has("ui.workflowStage");
  const nextSelectedId =
    state.uiState.selectedWidgetId &&
    mergedWidgets.some((w) => w.id === state.uiState.selectedWidgetId)
      ? state.uiState.selectedWidgetId
      : mergedWidgets[0]?.id ?? null;

  return {
    widgets: mergedWidgets,
    uiState: {
      ...state.uiState,
      selectedWidgetId: nextSelectedId,
      workflowStage: workflowDirty
        ? state.uiState.workflowStage
        : (remoteUiState?.workflowStage ?? state.uiState.workflowStage),
      unsavedInputs: mergedUnsaved,
    },
  };
}

function pushUndo(state: WorkspaceStoreState): HistorySnapshot[] {
  const entry: HistorySnapshot = {
    widgets: structuredClone(state.widgets),
    uiState: structuredClone(state.uiState),
  };
  return [...state.past.slice(-(MAX_UNDO_HISTORY - 1)), entry];
}

export const useWorkspaceStore = create<WorkspaceStoreState>((set) => ({
  workspaceId: null,
  ownerId: null,
  workspaceName: "",
  revision: 1,
  widgets: [],
  uiState: DEFAULT_UI_STATE,
  past: [],
  future: [],
  dirty: false,
  localMutationSeq: 0,
  pendingChangedKeys: [],
  inFlightOps: {},
  syncStatus: "synced",
  isOnline: typeof navigator !== "undefined" ? navigator.onLine : true,
  pendingQueueCount: 0,
  lastSyncedAt: null,
  recoveredFromLocal: false,
  activeConflict: null,
  devices: [],

  loadWorkspace: ({
    workspaceId,
    ownerId,
    workspaceName,
    revision,
    widgets,
    uiState,
    recoveredFromLocal = false,
    activeConflict = null,
  }) =>
    set({
      workspaceId,
      ownerId,
      workspaceName,
      revision,
      widgets: [...widgets].sort((a, b) => a.order - b.order),
      uiState: {
        ...DEFAULT_UI_STATE,
        ...uiState,
        openPanels: {
          ...DEFAULT_UI_STATE.openPanels,
          ...(uiState?.openPanels ?? {}),
        },
        unsavedInputs: { ...(uiState?.unsavedInputs ?? {}) },
      },
      past: [],
      future: [],
      dirty: recoveredFromLocal,
      pendingChangedKeys: [],
      inFlightOps: {},
      recoveredFromLocal,
      activeConflict,
      syncStatus: activeConflict
        ? "conflict"
        : recoveredFromLocal
          ? "queued"
          : "synced",
    }),

  addWidget: (type) =>
    set((state) => {
      const nextWidget = createDefaultWidget(type, state.widgets.length);
      return {
        past: pushUndo(state),
        future: [],
        widgets: [...state.widgets, nextWidget],
        uiState: {
          ...state.uiState,
          selectedWidgetId: nextWidget.id,
        },
        dirty: true,
        localMutationSeq: state.localMutationSeq + 1,
        pendingChangedKeys: appendChangedKeys(state.pendingChangedKeys, [
          `widget:${nextWidget.id}`,
          "widgets.order",
          "ui.selectedWidgetId",
        ]),
        syncStatus: state.isOnline ? "capturing" : "offline",
      };
    }),

  updateWidget: (widgetId, patch) =>
    set((state) => {
      const now = new Date().toISOString();
      const nextWidgets = state.widgets.map((w) =>
        w.id === widgetId
          ? {
              ...w,
              ...patch,
              config: patch.config ? { ...w.config, ...patch.config } : w.config,
              updatedAt: now,
            }
          : w
      );
      return {
        past: pushUndo(state),
        future: [],
        widgets: nextWidgets,
        dirty: true,
        localMutationSeq: state.localMutationSeq + 1,
        pendingChangedKeys: appendChangedKeys(state.pendingChangedKeys, [
          `widget:${widgetId}`,
        ]),
        syncStatus: state.isOnline ? "capturing" : "offline",
      };
    }),

  removeWidget: (widgetId) =>
    set((state) => {
      const filtered = state.widgets
        .filter((w) => w.id !== widgetId)
        .map((w, idx) => ({ ...w, order: idx }));
      const nextSelected =
        state.uiState.selectedWidgetId === widgetId
          ? filtered[0]?.id ?? null
          : state.uiState.selectedWidgetId;

      return {
        past: pushUndo(state),
        future: [],
        widgets: filtered,
        uiState: {
          ...state.uiState,
          selectedWidgetId: nextSelected,
        },
        dirty: true,
        localMutationSeq: state.localMutationSeq + 1,
        pendingChangedKeys: appendChangedKeys(state.pendingChangedKeys, [
          `widget:${widgetId}`,
          "widgets.order",
        ]),
        syncStatus: state.isOnline ? "capturing" : "offline",
      };
    }),

  reorderWidgets: (activeId, overId) =>
    set((state) => {
      if (activeId === overId) return state;
      const oldIndex = state.widgets.findIndex((w) => w.id === activeId);
      const newIndex = state.widgets.findIndex((w) => w.id === overId);
      if (oldIndex === -1 || newIndex === -1) return state;

      const reordered = [...state.widgets];
      const [moved] = reordered.splice(oldIndex, 1);
      reordered.splice(newIndex, 0, moved);
      const normalized = reordered.map((w, idx) => ({ ...w, order: idx }));

      return {
        past: pushUndo(state),
        future: [],
        widgets: normalized,
        dirty: true,
        localMutationSeq: state.localMutationSeq + 1,
        pendingChangedKeys: appendChangedKeys(state.pendingChangedKeys, [
          "widgets.order",
        ]),
        syncStatus: state.isOnline ? "capturing" : "offline",
      };
    }),

  setActiveTab: (activeTab) =>
    set((state) => {
      if (state.uiState.activeTab === activeTab) return state;
      return {
        uiState: { ...state.uiState, activeTab },
        dirty: true,
        localMutationSeq: state.localMutationSeq + 1,
        pendingChangedKeys: appendChangedKeys(state.pendingChangedKeys, [
          "ui.activeTab",
        ]),
      };
    }),

  selectWidget: (selectedWidgetId) =>
    set((state) => {
      if (state.uiState.selectedWidgetId === selectedWidgetId) return state;
      return {
        uiState: { ...state.uiState, selectedWidgetId },
        dirty: true,
        localMutationSeq: state.localMutationSeq + 1,
        pendingChangedKeys: appendChangedKeys(state.pendingChangedKeys, [
          "ui.selectedWidgetId",
        ]),
      };
    }),

  setScrollY: (scrollY) =>
    set((state) => {
      const nextScroll = Math.max(0, Math.round(scrollY));
      if (state.uiState.scrollY === nextScroll) return state;
      return {
        uiState: { ...state.uiState, scrollY: nextScroll },
        dirty: true,
        localMutationSeq: state.localMutationSeq + 1,
        pendingChangedKeys: appendChangedKeys(state.pendingChangedKeys, [
          "ui.scrollY",
        ]),
      };
    }),

  togglePanel: (panel) =>
    set((state) => ({
      uiState: {
        ...state.uiState,
        openPanels: {
          ...state.uiState.openPanels,
          [panel]: !state.uiState.openPanels[panel],
        },
      },
      dirty: true,
      localMutationSeq: state.localMutationSeq + 1,
      pendingChangedKeys: appendChangedKeys(state.pendingChangedKeys, [
        "ui.openPanels",
      ]),
    })),

  setWorkflowStage: (workflowStage) =>
    set((state) => {
      if (state.uiState.workflowStage === workflowStage) return state;
      return {
        past: pushUndo(state),
        future: [],
        uiState: { ...state.uiState, workflowStage },
        dirty: true,
        localMutationSeq: state.localMutationSeq + 1,
        pendingChangedKeys: appendChangedKeys(state.pendingChangedKeys, [
          "ui.workflowStage",
        ]),
      };
    }),

  setUnsavedInput: (key, value) =>
    set((state) => ({
      uiState: {
        ...state.uiState,
        unsavedInputs: {
          ...state.uiState.unsavedInputs,
          [key]: value,
        },
      },
      dirty: true,
      localMutationSeq: state.localMutationSeq + 1,
      pendingChangedKeys: appendChangedKeys(state.pendingChangedKeys, [
        `ui.unsavedInputs.${key}`,
      ]),
    })),

  undo: () =>
    set((state) => {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      const nextPast = state.past.slice(0, -1);
      const currentSnapshot: HistorySnapshot = {
        widgets: structuredClone(state.widgets),
        uiState: structuredClone(state.uiState),
      };
      return {
        past: nextPast,
        future: [currentSnapshot, ...state.future].slice(0, MAX_UNDO_HISTORY),
        widgets: previous.widgets,
        uiState: previous.uiState,
        dirty: true,
        localMutationSeq: state.localMutationSeq + 1,
        pendingChangedKeys: appendChangedKeys(state.pendingChangedKeys, [
          "workspace.state",
        ]),
      };
    }),

  redo: () =>
    set((state) => {
      if (state.future.length === 0) return state;
      const [nextSnapshot, ...restFuture] = state.future;
      return {
        past: pushUndo(state),
        future: restFuture,
        widgets: nextSnapshot.widgets,
        uiState: nextSnapshot.uiState,
        dirty: true,
        localMutationSeq: state.localMutationSeq + 1,
        pendingChangedKeys: appendChangedKeys(state.pendingChangedKeys, [
          "workspace.state",
        ]),
      };
    }),

  beginSyncOp: (operationId) => {
    let captured = { mutationSeq: 0, changedKeys: [] as string[] };
    set((state) => {
      captured = {
        mutationSeq: state.localMutationSeq,
        changedKeys: [...state.pendingChangedKeys],
      };
      return {
        pendingChangedKeys: [],
        inFlightOps: {
          ...state.inFlightOps,
          [operationId]: captured,
        },
      };
    });
    return captured;
  },

  finishSyncOp: (operationId, result) =>
    set((state) => {
      const finishedOp = state.inFlightOps[operationId];
      const nextInFlight = { ...state.inFlightOps };
      delete nextInFlight[operationId];

      if (!result) {
        return {
          inFlightOps: nextInFlight,
          pendingChangedKeys: finishedOp
            ? appendChangedKeys(state.pendingChangedKeys, finishedOp.changedKeys)
            : state.pendingChangedKeys,
          dirty: true,
        };
      }

      const protectedKeys = getProtectedKeys(
        state.pendingChangedKeys,
        nextInFlight
      );
      const hasPendingWork =
        state.pendingChangedKeys.length > 0 ||
        Object.keys(nextInFlight).length > 0 ||
        (finishedOp !== undefined &&
          state.localMutationSeq !== finishedOp.mutationSeq);

      if (!hasPendingWork && result.widgets && result.uiState) {
        const sortedRemote = [...result.widgets].sort((a, b) => a.order - b.order);
        const nextSelectedId =
          state.uiState.selectedWidgetId &&
          sortedRemote.some((w) => w.id === state.uiState.selectedWidgetId)
            ? state.uiState.selectedWidgetId
            : sortedRemote[0]?.id ?? null;

        return {
          revision: Math.max(state.revision, result.revision),
          widgets: sortedRemote,
          uiState: {
            ...state.uiState,
            selectedWidgetId: nextSelectedId,
            workflowStage:
              result.uiState.workflowStage ?? state.uiState.workflowStage,
            unsavedInputs: { ...(result.uiState.unsavedInputs ?? {}) },
          },
          inFlightOps: nextInFlight,
          dirty: false,
          recoveredFromLocal: false,
          pendingChangedKeys: [],
          syncStatus: "synced",
          lastSyncedAt: new Date().toISOString(),
        };
      }

      if (result.widgets && result.uiState) {
        const sortedRemote = [...result.widgets].sort((a, b) => a.order - b.order);
        const merged = mergeIncomingPreservingProtected(
          state,
          sortedRemote,
          result.uiState,
          protectedKeys
        );
        return {
          revision: Math.max(state.revision, result.revision),
          widgets: merged.widgets,
          uiState: merged.uiState,
          inFlightOps: nextInFlight,
          dirty: hasPendingWork,
          recoveredFromLocal: false,
          syncStatus: hasPendingWork
            ? state.isOnline
              ? "capturing"
              : "offline"
            : "synced",
          lastSyncedAt: new Date().toISOString(),
        };
      }

      return {
        revision: Math.max(state.revision, result.revision),
        inFlightOps: nextInFlight,
        dirty: hasPendingWork,
        recoveredFromLocal: false,
        syncStatus: hasPendingWork
          ? state.isOnline
            ? "capturing"
            : "offline"
          : "synced",
        lastSyncedAt: new Date().toISOString(),
      };
    }),

  setRevisionOnly: (revision) =>
    set((state) => ({
      revision: Math.max(state.revision, revision),
      lastSyncedAt: new Date().toISOString(),
    })),

  markSynced: (revision, syncedMutationSeq) =>
    set((state) => {
      const stillDirty =
        syncedMutationSeq !== undefined &&
        state.localMutationSeq !== syncedMutationSeq;
      return {
        revision,
        dirty: stillDirty ? state.dirty : false,
        recoveredFromLocal: false,
        pendingChangedKeys: stillDirty ? state.pendingChangedKeys : [],
        syncStatus: stillDirty
          ? state.isOnline
            ? "capturing"
            : "offline"
          : "synced",
        lastSyncedAt: new Date().toISOString(),
      };
    }),

  applyRemoteState: ({ revision, widgets, uiState }, options) =>
    set((state) => {
      const preserveViewState = options?.preserveViewState ?? false;
      const sortedRemoteWidgets = [...widgets].sort((a, b) => a.order - b.order);
      const protectedKeys = getProtectedKeys(
        state.pendingChangedKeys,
        state.inFlightOps
      );
      const hasProtectedWork =
        state.dirty || protectedKeys.size > 0 || Object.keys(state.inFlightOps).length > 0;

      if (preserveViewState && hasProtectedWork) {
        const merged = mergeIncomingPreservingProtected(
          state,
          sortedRemoteWidgets,
          uiState,
          protectedKeys
        );

        return {
          revision: options?.advanceRevisionOnlyWhenDirty
            ? Math.max(state.revision, revision)
            : state.revision,
          widgets: merged.widgets,
          uiState: merged.uiState,
          lastSyncedAt: new Date().toISOString(),
        };
      }

      const nextSelectedId = preserveViewState
        ? state.uiState.selectedWidgetId &&
          sortedRemoteWidgets.some((w) => w.id === state.uiState.selectedWidgetId)
          ? state.uiState.selectedWidgetId
          : sortedRemoteWidgets[0]?.id ?? null
        : uiState?.selectedWidgetId ?? null;

      return {
        revision,
        widgets: sortedRemoteWidgets,
        uiState: preserveViewState
          ? {
              ...state.uiState,
              selectedWidgetId: nextSelectedId,
              workflowStage: uiState?.workflowStage ?? state.uiState.workflowStage,
              unsavedInputs: { ...(uiState?.unsavedInputs ?? {}) },
            }
          : {
              ...state.uiState,
              ...uiState,
              openPanels: {
                ...state.uiState.openPanels,
                ...(uiState?.openPanels ?? {}),
              },
              unsavedInputs: { ...(uiState?.unsavedInputs ?? {}) },
            },
        dirty: false,
        pendingChangedKeys: [],
        inFlightOps: {},
        syncStatus: "synced",
        activeConflict: null,
        lastSyncedAt: new Date().toISOString(),
      };
    }),

  applyLivePatch: ({ widgets, uiState, changedKeys }) =>
    set((state) => {
      const sortedIncoming = [...widgets].sort((a, b) => a.order - b.order);
      const protectedKeys = getProtectedKeys(
        state.pendingChangedKeys,
        state.inFlightOps
      );
      const localDirtyWidgets = new Set<string>();
      for (const k of protectedKeys) {
        if (k.startsWith("widget:")) {
          localDirtyWidgets.add(k.slice("widget:".length));
        }
      }
      const localDirtyOrder =
        protectedKeys.has("widgets.order") || protectedKeys.has("workspace.state");
      const fullLocalProtect = protectedKeys.has("workspace.state");
      if (fullLocalProtect) return state;

      const fullReplace =
        changedKeys.length === 0 || changedKeys.includes("workspace.state");

      const incomingMap = new Map(sortedIncoming.map((w) => [w.id, w]));
      const widgetMap = new Map(state.widgets.map((w) => [w.id, w]));

      if (fullReplace) {
        if (protectedKeys.size === 0 && !state.dirty) {
          const nextSelected =
            state.uiState.selectedWidgetId &&
            sortedIncoming.some((w) => w.id === state.uiState.selectedWidgetId)
              ? state.uiState.selectedWidgetId
              : sortedIncoming[0]?.id ?? null;

          return {
            widgets: sortedIncoming,
            uiState: {
              ...state.uiState,
              selectedWidgetId: nextSelected,
              workflowStage:
                uiState?.workflowStage ?? state.uiState.workflowStage,
              unsavedInputs: { ...(uiState?.unsavedInputs ?? {}) },
            },
          };
        }
      } else {
        for (const key of changedKeys) {
          if (key.startsWith("widget:")) {
            const widgetId = key.slice("widget:".length);
            if (localDirtyWidgets.has(widgetId)) continue;
            const updated = incomingMap.get(widgetId);
            if (updated) {
              widgetMap.set(widgetId, updated);
            } else {
              widgetMap.delete(widgetId);
            }
          }
        }

        if (changedKeys.includes("widgets.order") && !localDirtyOrder) {
          const orderMap = new Map(
            sortedIncoming.map((w, idx) => [w.id, idx])
          );
          let extra = sortedIncoming.length;
          for (const [id, widget] of widgetMap.entries()) {
            const order = orderMap.get(id);
            if (order !== undefined) {
              widgetMap.set(id, { ...widget, order });
            } else {
              widgetMap.set(id, { ...widget, order: extra++ });
            }
          }
        }
      }

      const nextWidgets = fullReplace
        ? sortedIncoming.map((rw) =>
            localDirtyWidgets.has(rw.id)
              ? (widgetMap.get(rw.id) ?? rw)
              : rw
          )
        : Array.from(widgetMap.values()).sort((a, b) => a.order - b.order);

      const nextUnsaved: Record<string, unknown> = {
        ...state.uiState.unsavedInputs,
      };
      if (fullReplace) {
        for (const [k, v] of Object.entries(uiState?.unsavedInputs ?? {})) {
          if (!protectedKeys.has(`ui.unsavedInputs.${k}`)) {
            nextUnsaved[k] = v;
          }
        }
      } else {
        for (const key of changedKeys) {
          if (key.startsWith("ui.unsavedInputs.")) {
            const inputKey = key.slice("ui.unsavedInputs.".length);
            if (protectedKeys.has(`ui.unsavedInputs.${inputKey}`)) {
              continue;
            }
            if (uiState?.unsavedInputs && inputKey in uiState.unsavedInputs) {
              nextUnsaved[inputKey] = uiState.unsavedInputs[inputKey];
            } else {
              delete nextUnsaved[inputKey];
            }
          }
        }
      }

      const workflowDirty = protectedKeys.has("ui.workflowStage");
      const shouldUpdateWorkflow =
        !workflowDirty &&
        (fullReplace || changedKeys.includes("ui.workflowStage"));

      const nextSelected =
        state.uiState.selectedWidgetId &&
        nextWidgets.some((w) => w.id === state.uiState.selectedWidgetId)
          ? state.uiState.selectedWidgetId
          : nextWidgets[0]?.id ?? null;

      return {
        widgets: nextWidgets,
        uiState: {
          ...state.uiState,
          selectedWidgetId: nextSelected,
          workflowStage: shouldUpdateWorkflow
            ? (uiState?.workflowStage ?? state.uiState.workflowStage)
            : state.uiState.workflowStage,
          unsavedInputs: nextUnsaved,
        },
      };
    }),

  setSyncStatus: (syncStatus) => set({ syncStatus }),
  setOnline: (isOnline) =>
    set((state) => ({
      isOnline,
      syncStatus: !isOnline
        ? "offline"
        : state.pendingQueueCount > 0
          ? "queued"
          : state.activeConflict
            ? "conflict"
            : "synced",
    })),
  setPendingQueueCount: (pendingQueueCount) => set({ pendingQueueCount }),
  setActiveConflict: (activeConflict) =>
    set((state) => ({
      activeConflict,
      syncStatus: activeConflict ? "conflict" : state.isOnline ? "synced" : "offline",
    })),
  setDevices: (devices) => set({ devices }),
  clearChangedKeys: () => set({ pendingChangedKeys: [] }),
  reset: () =>
    set({
      workspaceId: null,
      ownerId: null,
      workspaceName: "",
      revision: 1,
      widgets: [],
      uiState: DEFAULT_UI_STATE,
      past: [],
      future: [],
      dirty: false,
      pendingChangedKeys: [],
      inFlightOps: {},
      syncStatus: "synced",
      recoveredFromLocal: false,
      activeConflict: null,
    }),
}));
