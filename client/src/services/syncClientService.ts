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

class SyncClientService {
  private socket: Socket | null = null;
  private isFlushing = false;
  private activeWorkspaceId: string | null = null;
  private listenersBound = false;

  public bindNetworkListeners(): void {
    if (typeof window === "undefined" || this.listenersBound) return;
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

        void this.flushQueue();
      });

      this.socket.on(
        "workspace:state_updated",
        async (payload: {
          workspaceId: string;
          state: WorkspaceStateRecord;
          sourceDeviceId: string | null;
        }) => {
          const device = await getOrCreateLocalDevice();
          if (payload.sourceDeviceId === device.deviceKey) return;

          const store = useWorkspaceStore.getState();
          if (store.workspaceId !== payload.workspaceId) return;

          store.applyRemoteState({
            revision: payload.state.revision,
            widgets: payload.state.widgets,
            uiState: payload.state.uiState,
          });

          if (db && store.ownerId) {
            await db.workspaceStates.put({
              workspaceId: payload.workspaceId,
              ownerId: store.ownerId,
              revision: payload.state.revision,
              widgets: payload.state.widgets,
              uiState: payload.state.uiState,
              sessionMeta: payload.state.sessionMeta,
              dirty: false,
              updatedAt: new Date().toISOString(),
            });
          }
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
        (payload: { workspaceId: string }) => {
          const store = useWorkspaceStore.getState();
          if (store.workspaceId === payload.workspaceId) {
            store.setActiveConflict(null);
          }
        }
      );

      this.socket.on("devices:updated", (payload: { devices: DeviceRecord[] }) => {
        useWorkspaceStore.getState().setDevices(payload.devices ?? []);
      });
    } else if (!this.socket.connected) {
      this.socket.connect();
    }

    return this.socket;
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

    try {
      for (const op of pendingOps) {
        if (!op.id) continue;
        try {
          const response = await workspaceService.pushSyncOperation({
            operationId: op.operationId,
            workspaceId: op.workspaceId,
            deviceId: op.deviceId,
            deviceName: op.deviceName,
            baseRevision: op.baseRevision,
            clientState: op.clientState,
            changedKeys: op.changedKeys,
          });

          await db.syncQueue.delete(op.id);

          const currentStore = useWorkspaceStore.getState();
          if (currentStore.workspaceId === op.workspaceId) {
            if (response.outcome === "auto_merged") {
              currentStore.applyRemoteState({
                revision: response.state.revision,
                widgets: response.state.widgets,
                uiState: response.state.uiState,
              });
            } else {
              currentStore.markSynced(response.state.revision);
            }
          }

          await db.workspaceStates.update(op.workspaceId, {
            revision: response.state.revision,
            dirty: false,
            updatedAt: new Date().toISOString(),
          });
        } catch (error) {
          if (error instanceof ApiClientError && error.status === 409) {
            await db.syncQueue.update(op.id, { status: "conflict" });
            useWorkspaceStore.getState().setSyncStatus("conflict");
            // Fetch latest open conflict to display
            const conflictRes = await workspaceService.listConflicts("open").catch(() => null);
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
      await this.refreshQueueCount();
    }
  }
}

export const syncClientService = new SyncClientService();
