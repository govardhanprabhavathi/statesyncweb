import { io, type Socket } from "socket.io-client";
import { db, getOrCreateLocalDevice } from "@/database/db";
import { ApiClientError } from "@/lib/api";
import { workspaceService } from "@/services/workspaceService";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type {
  ConflictRecordItem,
  DeviceRecord,
  WorkspaceStateRecord,
} from "@/types/workspace";

function getSocketBaseUrl(): string {
  const apiUrl =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  return apiUrl.replace(/\/api\/?$/, "");
}

type TabSyncMessage =
  | {
      type: "workspace:state_updated";
      workspaceId: string;
      state: WorkspaceStateRecord;
      sourceTabId: string | null;
    }
  | {
      type: "workspace:live_patch";
      workspaceId: string;
      widgets: WorkspaceStateRecord["widgets"];
      uiState: WorkspaceStateRecord["uiState"];
      changedKeys: string[];
      sourceTabId: string | null;
    }
  | { type: "workspaces:updated" }
  | { type: "sync:conflict_resolved"; workspaceId: string };

class SyncClientService {
  private socket: Socket | null = null;
  private isFlushing = false;
  private activeWorkspaceId: string | null = null;
  private listenersBound = false;
  private broadcastChannel: BroadcastChannel | null = null;
  private workspaceListListeners = new Set<() => void>();
  private reconnectListeners = new Set<(workspaceId: string) => void>();
  private livePatchTimer: ReturnType<typeof setTimeout> | null = null;
  private lastLivePatchAt = 0;
  private pendingLivePatch: {
    workspaceId: string;
    widgets: WorkspaceStateRecord["widgets"];
    uiState: WorkspaceStateRecord["uiState"];
    changedKeys: string[];
  } | null = null;
  private readonly tabId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? `tab-${crypto.randomUUID()}`
      : `tab-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  public getTabId(): string {
    return this.tabId;
  }

  private ensureBroadcastChannel(): void {
    if (
      typeof window === "undefined" ||
      this.broadcastChannel ||
      !("BroadcastChannel" in window)
    ) {
      return;
    }

    this.broadcastChannel = new BroadcastChannel("statesync_tab_sync");
    this.broadcastChannel.onmessage = (event: MessageEvent<TabSyncMessage>) => {
      const msg = event.data;
      if (!msg || typeof msg !== "object") return;

      if (msg.type === "workspace:state_updated") {
        void this.handleIncomingRemoteState(
          msg.workspaceId,
          msg.state,
          msg.sourceTabId
        );
      } else if (msg.type === "workspace:live_patch") {
        this.handleIncomingLivePatch(
          msg.workspaceId,
          msg.widgets,
          msg.uiState,
          msg.changedKeys,
          msg.sourceTabId
        );
      } else if (msg.type === "workspaces:updated") {
        for (const listener of this.workspaceListListeners) {
          listener();
        }
      } else if (msg.type === "sync:conflict_resolved") {
        const store = useWorkspaceStore.getState();
        if (store.workspaceId === msg.workspaceId) {
          store.setActiveConflict(null);
        }
      }
    };
  }

  private handleIncomingLivePatch(
    workspaceId: string,
    widgets: WorkspaceStateRecord["widgets"],
    uiState: WorkspaceStateRecord["uiState"],
    changedKeys: string[],
    sourceTabId?: string | null
  ): void {
    if (sourceTabId && sourceTabId === this.tabId) return;

    const store = useWorkspaceStore.getState();
    if (store.workspaceId !== workspaceId) return;

    store.applyLivePatch({
      widgets,
      uiState,
      changedKeys,
    });
  }

  private async dispatchLivePatch(payload: {
    workspaceId: string;
    widgets: WorkspaceStateRecord["widgets"];
    uiState: WorkspaceStateRecord["uiState"];
    changedKeys: string[];
  }): Promise<void> {
    this.lastLivePatchAt = Date.now();
    this.ensureBroadcastChannel();

    this.broadcastChannel?.postMessage({
      type: "workspace:live_patch",
      workspaceId: payload.workspaceId,
      widgets: payload.widgets,
      uiState: payload.uiState,
      changedKeys: payload.changedKeys,
      sourceTabId: this.tabId,
    } satisfies TabSyncMessage);

    if (this.socket?.connected) {
      const device = await getOrCreateLocalDevice();
      this.socket.emit("workspace:live_patch", {
        workspaceId: payload.workspaceId,
        widgets: payload.widgets,
        uiState: payload.uiState,
        changedKeys: payload.changedKeys,
        sourceDeviceId: device.deviceKey,
        sourceTabId: this.tabId,
      });
    }
  }

  public emitLivePatch(
    workspaceId: string,
    widgets: WorkspaceStateRecord["widgets"],
    uiState: WorkspaceStateRecord["uiState"],
    changedKeys: string[]
  ): void {
    const hasSubstantiveChange = changedKeys.some(
      (k) =>
        k === "workspace.state" ||
        k === "widgets.order" ||
        k.startsWith("widget:") ||
        k === "ui.workflowStage" ||
        k.startsWith("ui.unsavedInputs.")
    );
    if (!hasSubstantiveChange) return;

    const THROTTLE_MS = 50;
    const now = Date.now();
    const payload = {
      workspaceId,
      widgets: structuredClone(widgets),
      uiState: structuredClone(uiState),
      changedKeys: [...changedKeys],
    };

    if (now - this.lastLivePatchAt >= THROTTLE_MS) {
      if (this.livePatchTimer) {
        clearTimeout(this.livePatchTimer);
        this.livePatchTimer = null;
      }
      this.pendingLivePatch = null;
      void this.dispatchLivePatch(payload);
      return;
    }

    this.pendingLivePatch = payload;
    if (!this.livePatchTimer) {
      const delay = Math.max(10, THROTTLE_MS - (now - this.lastLivePatchAt));
      this.livePatchTimer = setTimeout(() => {
        this.livePatchTimer = null;
        const next = this.pendingLivePatch;
        this.pendingLivePatch = null;
        if (next) {
          void this.dispatchLivePatch(next);
        }
      }, delay);
    }
  }

  private async handleIncomingRemoteState(
    workspaceId: string,
    remoteState: WorkspaceStateRecord,
    sourceTabId?: string | null
  ): Promise<void> {
    if (sourceTabId && sourceTabId === this.tabId) return;

    const store = useWorkspaceStore.getState();
    if (store.workspaceId !== workspaceId) return;
    if (remoteState.revision <= store.revision) return;

    store.applyRemoteState(
      {
        revision: remoteState.revision,
        widgets: remoteState.widgets,
        uiState: remoteState.uiState,
      },
      { preserveViewState: true }
    );

    const updatedStore = useWorkspaceStore.getState();
    if (db && updatedStore.ownerId && !updatedStore.dirty) {
      await db.workspaceStates.put({
        workspaceId,
        ownerId: updatedStore.ownerId,
        revision: remoteState.revision,
        widgets: remoteState.widgets,
        uiState: remoteState.uiState,
        sessionMeta: remoteState.sessionMeta,
        dirty: false,
        updatedAt: new Date().toISOString(),
      });
    }
  }

  public bindNetworkListeners(): void {
    if (typeof window === "undefined") return;
    this.ensureBroadcastChannel();
    if (this.listenersBound) return;
    this.listenersBound = true;

    window.addEventListener("online", () => {
      useWorkspaceStore.getState().setOnline(true);
      this.connect();
      void this.flushQueue();
    });

    window.addEventListener("offline", () => {
      useWorkspaceStore.getState().setOnline(false);
    });
  }

  public connect(): Socket | null {
    if (typeof window === "undefined") return null;
    this.bindNetworkListeners();

    if (this.socket?.connected) {
      return this.socket;
    }

    if (!this.socket) {
      this.socket = io(getSocketBaseUrl(), {
        withCredentials: true,
        transports: ["websocket", "polling"],
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 10000,
      });

      this.socket.on("connect", async () => {
        const device = await getOrCreateLocalDevice();
        this.socket?.emit("device:register", {
          deviceKey: device.deviceKey,
          name: device.name,
          platform: device.platform,
          activeWorkspaceId: this.activeWorkspaceId,
        });

        if (this.activeWorkspaceId) {
          this.socket?.emit("workspace:join", {
            workspaceId: this.activeWorkspaceId,
          });
        }

        await this.flushQueue();

        if (this.activeWorkspaceId) {
          for (const listener of this.reconnectListeners) {
            listener(this.activeWorkspaceId);
          }
        }
      });

      this.socket.on(
        "workspace:state_updated",
        async (payload: {
          workspaceId: string;
          state: WorkspaceStateRecord;
          sourceDeviceId: string | null;
          sourceTabId?: string | null;
        }) => {
          await this.handleIncomingRemoteState(
            payload.workspaceId,
            payload.state,
            payload.sourceTabId
          );
        }
      );

      this.socket.on(
        "workspace:live_patch",
        (payload: {
          workspaceId: string;
          widgets: WorkspaceStateRecord["widgets"];
          uiState: WorkspaceStateRecord["uiState"];
          changedKeys?: string[];
          sourceTabId?: string | null;
        }) => {
          this.handleIncomingLivePatch(
            payload.workspaceId,
            payload.widgets,
            payload.uiState,
            payload.changedKeys ?? [],
            payload.sourceTabId
          );
        }
      );

      this.socket.on(
        "sync:conflict",
        (payload: { workspaceId: string; conflict: ConflictRecordItem }) => {
          const store = useWorkspaceStore.getState();
          if (store.workspaceId === payload.workspaceId) {
            store.setActiveConflict(payload.conflict);
          }
        }
      );

      this.socket.on(
        "sync:conflict_resolved",
        async (payload: { workspaceId: string }) => {
          await this.clearWorkspaceConflicts(payload.workspaceId);
          const store = useWorkspaceStore.getState();
          if (store.workspaceId === payload.workspaceId) {
            store.setActiveConflict(null);
            for (const listener of this.reconnectListeners) {
              listener(payload.workspaceId);
            }
          }
        }
      );

      this.socket.on("devices:updated", (payload: { devices: DeviceRecord[] }) => {
        useWorkspaceStore.getState().setDevices(payload.devices ?? []);
      });

      this.socket.on("workspaces:updated", () => {
        for (const listener of this.workspaceListListeners) {
          listener();
        }
      });
    } else if (!this.socket.connected) {
      this.socket.connect();
    }

    return this.socket;
  }

  public onWorkspacesUpdated(callback: () => void): () => void {
    this.workspaceListListeners.add(callback);
    return () => {
      this.workspaceListListeners.delete(callback);
    };
  }

  public onReconnect(callback: (workspaceId: string) => void): () => void {
    this.reconnectListeners.add(callback);
    return () => {
      this.reconnectListeners.delete(callback);
    };
  }

  public notifyConflictResolved(workspaceId: string): void {
    this.broadcastChannel?.postMessage({
      type: "sync:conflict_resolved",
      workspaceId,
    } satisfies TabSyncMessage);
  }

  public async clearWorkspaceConflicts(workspaceId: string): Promise<void> {
    if (!db) return;
    await db.syncQueue
      .where("workspaceId")
      .equals(workspaceId)
      .filter((op) => op.status === "conflict")
      .delete();
    await this.refreshQueueCount();
  }

  public joinWorkspace(workspaceId: string): void {
    this.activeWorkspaceId = workspaceId;
    const sock = this.connect();
    if (sock?.connected) {
      sock.emit("workspace:join", { workspaceId });
    }
  }

  public leaveWorkspace(workspaceId: string): void {
    if (this.activeWorkspaceId === workspaceId) {
      this.activeWorkspaceId = null;
    }
    if (this.socket?.connected) {
      this.socket.emit("workspace:leave", { workspaceId });
    }
  }

  public disconnect(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  public async refreshQueueCount(ownerId?: string): Promise<number> {
    if (!db) return 0;
    const rows = ownerId
      ? await db.syncQueue.where("ownerId").equals(ownerId).toArray()
      : await db.syncQueue.toArray();
    const pendingCount = rows.filter((r) => r.status !== "conflict").length;
    useWorkspaceStore.getState().setPendingQueueCount(pendingCount);
    return pendingCount;
  }

  public async flushQueue(): Promise<void> {
    if (!db || this.isFlushing) return;
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      useWorkspaceStore.getState().setOnline(false);
      return;
    }

    const pendingOps = await db.syncQueue
      .where("status")
      .equals("pending")
      .sortBy("id");

    if (pendingOps.length === 0) {
      await this.refreshQueueCount();
      return;
    }

    this.isFlushing = true;
    const store = useWorkspaceStore.getState();
    store.setSyncStatus("syncing");
    let stoppedWithError = false;
    const latestRevisionByWorkspace = new Map<string, number>();

    try {
      for (const op of pendingOps) {
        if (!op.id) continue;
        const trackedRev = latestRevisionByWorkspace.get(op.workspaceId);
        const effectiveBaseRevision =
          trackedRev !== undefined
            ? Math.max(op.baseRevision, trackedRev)
            : op.baseRevision;

        try {
          const response = await workspaceService.pushSyncOperation({
            operationId: op.operationId,
            workspaceId: op.workspaceId,
            deviceId: op.deviceId,
            deviceName: op.deviceName,
            sourceTabId: op.sourceTabId ?? this.tabId,
            baseRevision: effectiveBaseRevision,
            clientState: op.clientState,
            changedKeys: op.changedKeys,
          });

          latestRevisionByWorkspace.set(op.workspaceId, response.state.revision);
          await db.syncQueue.delete(op.id);

          const currentStore = useWorkspaceStore.getState();
          if (currentStore.workspaceId === op.workspaceId) {
            const isFromThisTab = !op.sourceTabId || op.sourceTabId === this.tabId;
            const hasNewerLocalEdits =
              isFromThisTab &&
              op.mutationSeq !== undefined &&
              currentStore.localMutationSeq !== op.mutationSeq;

            if (!isFromThisTab) {
              currentStore.applyRemoteState(
                {
                  revision: response.state.revision,
                  widgets: response.state.widgets,
                  uiState: response.state.uiState,
                },
                { preserveViewState: true, advanceRevisionOnlyWhenDirty: true }
              );
            } else if (response.outcome === "auto_merged") {
              currentStore.applyRemoteState(
                {
                  revision: response.state.revision,
                  widgets: response.state.widgets,
                  uiState: response.state.uiState,
                },
                {
                  preserveViewState: true,
                  advanceRevisionOnlyWhenDirty: hasNewerLocalEdits,
                }
              );
            } else {
              currentStore.markSynced(response.state.revision, op.mutationSeq);
            }
          }

          const postStore = useWorkspaceStore.getState();
          const isStillDirtyHere =
            postStore.workspaceId === op.workspaceId && postStore.dirty;
          await db.workspaceStates.update(op.workspaceId, {
            revision: response.state.revision,
            ...(isStillDirtyHere
              ? {}
              : {
                  widgets: response.state.widgets,
                  uiState: response.state.uiState,
                  dirty: false,
                }),
            updatedAt: new Date().toISOString(),
          });

          if (response.outcome !== "duplicate") {
            this.broadcastChannel?.postMessage({
              type: "workspace:state_updated",
              workspaceId: op.workspaceId,
              state: response.state,
              sourceTabId: this.tabId,
            } satisfies TabSyncMessage);
            this.broadcastChannel?.postMessage({
              type: "workspaces:updated",
            } satisfies TabSyncMessage);
          }
        } catch (error) {
          stoppedWithError = true;
          if (error instanceof ApiClientError && error.status === 409) {
            await db.syncQueue.update(op.id, { status: "conflict" });
            useWorkspaceStore.getState().setSyncStatus("conflict");
            const conflictRes = await workspaceService
              .listConflicts("open")
              .catch(() => null);
            const matching = conflictRes?.conflicts.find((c) => {
              const cWsId =
                typeof c.workspaceId === "string"
                  ? c.workspaceId
                  : c.workspaceId?._id;
              return cWsId === op.workspaceId;
            });
            if (matching) {
              useWorkspaceStore.getState().setActiveConflict(matching);
            }
            break;
          }

          if (error instanceof ApiClientError && error.status === 0) {
            useWorkspaceStore.getState().setOnline(false);
            break;
          }

          useWorkspaceStore.getState().setSyncStatus("error");
          break;
        }
      }
    } finally {
      this.isFlushing = false;
      const remaining = await this.refreshQueueCount();
      if (
        !stoppedWithError &&
        remaining > 0 &&
        (typeof navigator === "undefined" || navigator.onLine)
      ) {
        void this.flushQueue();
      }
    }
  }
}

export const syncClientService = new SyncClientService();
