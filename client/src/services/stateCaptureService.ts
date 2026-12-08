import { db, getOrCreateLocalDevice } from "@/database/db";
import { syncClientService } from "@/services/syncClientService";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { WorkspaceStateRecord } from "@/types/workspace";

class StateCaptureService {
  private unsubscribe: (() => void) | null = null;
  private localSaveTimer: ReturnType<typeof setTimeout> | null = null;
  private remoteSyncTimer: ReturnType<typeof setTimeout> | null = null;
  private lastCapturedSeq = 0;

  public startCapture(): () => void {
    this.stopCapture();
    syncClientService.bindNetworkListeners();

    this.lastCapturedSeq = useWorkspaceStore.getState().localMutationSeq;

    this.unsubscribe = useWorkspaceStore.subscribe((state) => {
      if (!state.workspaceId || !state.ownerId) return;
      if (state.localMutationSeq === this.lastCapturedSeq) return;
      this.lastCapturedSeq = state.localMutationSeq;

      syncClientService.emitLivePatch(
        state.workspaceId,
        state.widgets,
        state.uiState,
        state.pendingChangedKeys
      );

      if (this.localSaveTimer) clearTimeout(this.localSaveTimer);
      this.localSaveTimer = setTimeout(() => {
        void this.persistLocalState();
      }, 250);

      if (this.remoteSyncTimer) clearTimeout(this.remoteSyncTimer);
      this.remoteSyncTimer = setTimeout(() => {
        void this.enqueueRemoteSync();
      }, 350);
    });

    const handlePageHide = () => {
      const state = useWorkspaceStore.getState();
      if (!state.workspaceId || !state.dirty) return;
      void this.persistLocalState(true);

      if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        const apiBase =
          process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
          "http://localhost:5000/api";
        const blob = new Blob(
          [
            JSON.stringify({
              workspaceId: state.workspaceId,
              interrupted: true,
            }),
          ],
          { type: "application/json" }
        );
        navigator.sendBeacon(`${apiBase}/recovery/mark-interrupted`, blob);
      }
    };

    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", handlePageHide);
    }

    return () => {
      if (typeof window !== "undefined") {
        window.removeEventListener("pagehide", handlePageHide);
      }
      this.stopCapture();
    };
  }

  public stopCapture(): void {
    const state = useWorkspaceStore.getState();
    if (state.workspaceId && state.ownerId && state.dirty && !state.activeConflict) {
      void this.enqueueRemoteSync();
    }
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    if (this.localSaveTimer) {
      clearTimeout(this.localSaveTimer);
      this.localSaveTimer = null;
    }
    if (this.remoteSyncTimer) {
      clearTimeout(this.remoteSyncTimer);
      this.remoteSyncTimer = null;
    }
  }

  public async persistLocalState(interrupted = false): Promise<void> {
    if (!db) return;
    const state = useWorkspaceStore.getState();
    if (!state.workspaceId || !state.ownerId) return;

    const device = await getOrCreateLocalDevice();

    await db.workspaceStates.put({
      workspaceId: state.workspaceId,
      ownerId: state.ownerId,
      revision: state.revision,
      widgets: state.widgets,
      uiState: state.uiState,
      sessionMeta: {
        lastDeviceId: device.deviceKey,
        lastDeviceName: device.name,
        isDirty: state.dirty,
        interrupted,
        lastCapturedAt: new Date().toISOString(),
      },
      dirty: state.dirty,
      updatedAt: new Date().toISOString(),
    });
  }

  public async enqueueRemoteSync(): Promise<void> {
    if (!db) return;
    const state = useWorkspaceStore.getState();
    if (!state.workspaceId || !state.ownerId || !state.dirty) return;
    if (state.activeConflict) return;

    await this.persistLocalState(false);

    const device = await getOrCreateLocalDevice();
    const operationId =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `op-${crypto.randomUUID()}`
        : `op-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

    const changedKeys = [...state.pendingChangedKeys];
    const mutationSeq = state.localMutationSeq;
    state.clearChangedKeys();

    await db.syncQueue.add({
      operationId,
      workspaceId: state.workspaceId,
      ownerId: state.ownerId,
      deviceId: device.deviceKey,
      deviceName: device.name,
      baseRevision: state.revision,
      clientState: {
        widgets: structuredClone(state.widgets),
        uiState: structuredClone(state.uiState),
      },
      changedKeys,
      mutationSeq,
      sourceTabId: syncClientService.getTabId(),
      status: "pending",
      createdAt: new Date().toISOString(),
    });

    await syncClientService.refreshQueueCount(state.ownerId);

    if (typeof navigator === "undefined" || navigator.onLine) {
      await syncClientService.flushQueue();
    } else {
      useWorkspaceStore.getState().setSyncStatus("offline");
    }
  }

  public async resolveInitialStateWithLocalRecovery(
    workspaceId: string,
    ownerId: string,
    serverState: WorkspaceStateRecord
  ): Promise<{ state: WorkspaceStateRecord; recoveredFromLocal: boolean }> {
    if (!db) {
      return { state: serverState, recoveredFromLocal: false };
    }

    const localRow = await db.workspaceStates.get(workspaceId);
    const pendingOps = await db.syncQueue
      .where("workspaceId")
      .equals(workspaceId)
      .filter((op) => op.ownerId === ownerId && op.status === "pending")
      .count();

    if (
      localRow &&
      localRow.ownerId === ownerId &&
      (localRow.dirty || pendingOps > 0) &&
      localRow.revision >= serverState.revision
    ) {
      return {
        state: {
          workspaceId,
          ownerId,
          revision: localRow.revision,
          widgets: localRow.widgets,
          uiState: localRow.uiState,
          sessionMeta: localRow.sessionMeta,
          updatedAt: localRow.updatedAt,
        },
        recoveredFromLocal: true,
      };
    }

    await db.workspaceStates.put({
      workspaceId,
      ownerId,
      revision: serverState.revision,
      widgets: serverState.widgets,
      uiState: serverState.uiState,
      sessionMeta: serverState.sessionMeta,
      dirty: false,
      updatedAt: new Date().toISOString(),
    });

    return { state: serverState, recoveredFromLocal: false };
  }
}

export const stateCaptureService = new StateCaptureService();
