"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
} from "@dnd-kit/sortable";
import {
  ArrowLeft,
  BarChart3,
  Calculator,
  Camera,
  CheckSquare,
  Eye,
  FileText,
  History,
  LayoutGrid,
  LineChart,
  Loader2,
  PanelLeft,
  PanelRight,
  PieChart,
  Redo2,
  RotateCcw,
  Table2,
  Undo2,
} from "lucide-react";
import { SortableWidgetCard } from "@/components/editor/SortableWidgetCard";
import { WidgetInspector } from "@/components/editor/WidgetInspector";
import { Button } from "@/components/ui/Button";
import { StatusDot } from "@/components/ui/ConsolePrimitives";
import { MagneticDotGrid } from "@/components/ui/MagneticDotGrid";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { WorkspaceEditorSkeleton } from "@/components/ui/Skeleton";
import { db, getOrCreateLocalDevice } from "@/database/db";
import { useAuth } from "@/hooks/useAuth";
import { ApiClientError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { stateCaptureService } from "@/services/stateCaptureService";
import { syncClientService } from "@/services/syncClientService";
import { workspaceService } from "@/services/workspaceService";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type {
  EditorTab,
  StateHistoryItem,
  WidgetType,
} from "@/types/workspace";

const WIDGET_PALETTE: Array<{
  type: WidgetType;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}> = [
  { type: "text", label: "Text note", icon: FileText },
  { type: "bar", label: "Bar chart", icon: BarChart3 },
  { type: "line", label: "Line chart", icon: LineChart },
  { type: "pie", label: "Pie chart", icon: PieChart },
  { type: "table", label: "Data table", icon: Table2 },
  { type: "calculator", label: "Calculator", icon: Calculator },
  { type: "task", label: "Checklist", icon: CheckSquare },
];

export function WorkspaceEditorClient({ workspaceId }: { workspaceId: string }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [snapshotSaving, setSnapshotSaving] = useState(false);
  const [snapshotNotice, setSnapshotNotice] = useState<string | null>(null);
  const [historyItems, setHistoryItems] = useState<StateHistoryItem[]>([]);
  const scrollRestoredRef = useRef(false);

  const {
    workspaceName,
    revision,
    widgets,
    uiState,
    past,
    future,
    syncStatus,
    pendingQueueCount,
    recoveredFromLocal,
    activeConflict,
    loadWorkspace,
    addWidget,
    updateWidget,
    removeWidget,
    reorderWidgets,
    setActiveTab,
    selectWidget,
    setScrollY,
    togglePanel,
    setWorkflowStage,
    setUnsavedInput,
    undo,
    redo,
    applyRemoteState,
    setActiveConflict,
  } = useWorkspaceStore();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const fetchHistory = useCallback(async () => {
    try {
      const res = await workspaceService.listWorkspaceHistory(workspaceId);
      setHistoryItems(res.snapshots);
    } catch {
      // Offline or unavailable
    }
  }, [workspaceId]);

  const reconcileWithServer = useCallback(async () => {
    if (!user || (typeof navigator !== "undefined" && !navigator.onLine)) return;
    try {
      const res = await workspaceService.getWorkspace(workspaceId);
      const store = useWorkspaceStore.getState();
      if (store.workspaceId !== workspaceId) return;

      if (res.state.revision > store.revision) {
        store.applyRemoteState(
          {
            revision: res.state.revision,
            widgets: res.state.widgets,
            uiState: res.state.uiState,
          },
          { preserveViewState: true }
        );
        const nextStore = useWorkspaceStore.getState();
        if (db && !nextStore.dirty) {
          await db.workspaceStates.put({
            workspaceId,
            ownerId: user.id,
            revision: res.state.revision,
            widgets: res.state.widgets,
            uiState: res.state.uiState,
            sessionMeta: res.state.sessionMeta,
            dirty: false,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    } catch {
      // Offline or transient error
    }
  }, [workspaceId, user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    scrollRestoredRef.current = false;

    workspaceService
      .getWorkspace(workspaceId)
      .then(async (res) => {
        if (!active) return;
        const resolved =
          await stateCaptureService.resolveInitialStateWithLocalRecovery(
            workspaceId,
            user.id,
            res.state
          );
        if (!active) return;

        loadWorkspace({
          workspaceId,
          ownerId: user.id,
          workspaceName: res.workspace.name,
          revision: resolved.state.revision,
          widgets: resolved.state.widgets,
          uiState: resolved.state.uiState,
          recoveredFromLocal: resolved.recoveredFromLocal,
          activeConflict: null,
        });

        syncClientService.joinWorkspace(workspaceId);
        void fetchHistory();
      })
      .catch((err: unknown) => {
        if (!active) return;
        setLoadError(
          err instanceof ApiClientError
            ? err.message
            : "Failed to load workspace"
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const stopCapture = stateCaptureService.startCapture();

    const unsubReconnect = syncClientService.onReconnect((reconnectedWsId) => {
      if (reconnectedWsId === workspaceId) {
        void reconcileWithServer();
      }
    });

    const handleResumeReconcile = () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        void reconcileWithServer();
      }
    };

    window.addEventListener("focus", handleResumeReconcile);
    document.addEventListener("visibilitychange", handleResumeReconcile);

    return () => {
      active = false;
      stopCapture();
      unsubReconnect();
      window.removeEventListener("focus", handleResumeReconcile);
      document.removeEventListener("visibilitychange", handleResumeReconcile);
      syncClientService.leaveWorkspace(workspaceId);
    };
  }, [workspaceId, user, loadWorkspace, fetchHistory, reconcileWithServer]);

  useEffect(() => {
    if (!loading && !scrollRestoredRef.current && uiState.scrollY > 0) {
      scrollRestoredRef.current = true;
      requestAnimationFrame(() => {
        window.scrollTo({ top: uiState.scrollY, behavior: "instant" });
      });
    }
  }, [loading, uiState.scrollY]);

  useEffect(() => {
    if (loading) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const onScroll = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        setScrollY(window.scrollY);
      }, 300);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (timer) clearTimeout(timer);
    };
  }, [loading, setScrollY]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      reorderWidgets(String(active.id), String(over.id));
    }
  };

  const handleForceSaveAndSnapshot = async () => {
    setSnapshotSaving(true);
    setSnapshotNotice(null);
    try {
      await stateCaptureService.enqueueRemoteSync();
      const device = await getOrCreateLocalDevice();
      const label = `Checkpoint (${uiState.workflowStage}) · rev ${revision}`;
      await workspaceService.createSnapshot(workspaceId, {
        label,
        deviceId: device.deviceKey,
        deviceName: device.name,
      });
      setSnapshotNotice("Snapshot saved to MongoDB");
      void fetchHistory();
      setTimeout(() => setSnapshotNotice(null), 3000);
    } catch {
      setSnapshotNotice("Saved locally in IndexedDB (offline)");
      setTimeout(() => setSnapshotNotice(null), 3000);
    } finally {
      setSnapshotSaving(false);
    }
  };

  const handleRestoreSnapshot = async (historyId: string) => {
    try {
      const res = await workspaceService.restoreSnapshot(workspaceId, historyId);
      applyRemoteState({
        revision: res.state.revision,
        widgets: res.state.widgets,
        uiState: res.state.uiState,
      });
      void fetchHistory();
    } catch {
      // Handled via sync status
    }
  };

  const handleQuickResolveConflict = async (
    strategy: "keep_local" | "keep_server"
  ) => {
    if (!activeConflict) return;
    try {
      const res = await workspaceService.resolveConflict(activeConflict.id, {
        strategy,
      });
      await syncClientService.clearWorkspaceConflicts(workspaceId);
      syncClientService.notifyConflictResolved(workspaceId);
      setActiveConflict(null);
      applyRemoteState({
        revision: res.state.revision,
        widgets: res.state.widgets,
        uiState: res.state.uiState,
      });
      void fetchHistory();
    } catch {
      // Handled cleanly
    }
  };

  if (loading) {
    return <WorkspaceEditorSkeleton />;
  }

  if (loadError) {
    return (
      <div className="rounded-2xl border border-[#e5484d]/30 bg-[#e5484d]/10 p-6 text-center space-y-3">
        <p className="text-sm font-medium text-[#e5484d]">{loadError}</p>
        <Link
          href="/dashboard/workspaces"
          className="inline-flex h-9 items-center gap-2 rounded-full border border-[#2a2a2a] bg-[#161616] px-4 text-xs font-medium text-white"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          Back to workspaces
        </Link>
      </div>
    );
  }

  const selectedWidget =
    widgets.find((w) => w.id === uiState.selectedWidgetId) ?? null;

  return (
    <div className="space-y-4">
      {/* Editor Top Bar */}
      <div className="rounded-2xl border border-[#2a2a2a] bg-[#161616] px-3.5 sm:px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <Link
            href="/dashboard/workspaces"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#2a2a2a] bg-[#0a0a0a] text-[#a8a8a8] hover:text-white"
            aria-label="Back to workspaces"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-medium text-white truncate">
                {workspaceName}
              </h1>
              <span className="whitespace-nowrap shrink-0 rounded-full border border-[#2a2a2a] bg-[#0a0a0a] px-2 py-0.5 font-mono text-[11px] text-[#8e8e93] tabular-nums">
                rev {revision}
              </span>
            </div>
            <p className="text-xs text-[#6e6e73] tabular-nums truncate">
              <span className="capitalize">{uiState.workflowStage}</span> &middot;{" "}
              {uiState.scrollY}px scroll
            </p>
          </div>
        </div>

        <SegmentedControl<EditorTab>
          surface="dark"
          value={uiState.activeTab}
          onChange={(tabId) => {
            setActiveTab(tabId);
            if (tabId === "history") void fetchHistory();
          }}
          options={[
            { value: "canvas", label: "Builder", icon: LayoutGrid },
            { value: "preview", label: "Preview", icon: Eye },
            { value: "data", label: "State", icon: FileText },
            { value: "history", label: "Snapshots", icon: History },
          ]}
          className="order-3 w-full justify-between sm:justify-start lg:order-none lg:w-auto"
        />

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => togglePanel("palette")}
            title="Toggle widget palette"
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-full border cursor-pointer",
              uiState.openPanels.palette
                ? "border-[#3b82f6]/50 bg-[#1f1f1f] text-white"
                : "border-[#2a2a2a] bg-[#0a0a0a] text-[#6e6e73]"
            )}
          >
            <PanelLeft className="h-4 w-4" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => togglePanel("inspector")}
            title="Toggle properties panel"
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-full border cursor-pointer",
              uiState.openPanels.inspector
                ? "border-[#3b82f6]/50 bg-[#1f1f1f] text-white"
                : "border-[#2a2a2a] bg-[#0a0a0a] text-[#6e6e73]"
            )}
          >
            <PanelRight className="h-4 w-4" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={undo}
            disabled={past.length === 0}
            aria-label="Undo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#2a2a2a] bg-[#0a0a0a] text-[#a8a8a8] hover:text-white disabled:opacity-35 cursor-pointer"
          >
            <Undo2 className="h-4 w-4" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={redo}
            disabled={future.length === 0}
            aria-label="Redo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#2a2a2a] bg-[#0a0a0a] text-[#a8a8a8] hover:text-white disabled:opacity-35 cursor-pointer"
          >
            <Redo2 className="h-4 w-4" strokeWidth={1.5} />
          </button>

          <Button
            type="button"
            variant="dark-primary"
            size="sm"
            onClick={handleForceSaveAndSnapshot}
            disabled={snapshotSaving}
          >
            {snapshotSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
            ) : (
              <Camera className="h-3.5 w-3.5" strokeWidth={1.5} />
            )}
            Snapshot
          </Button>
        </div>
      </div>

      {/* Notices */}
      {recoveredFromLocal && (
        <div className="rounded-2xl border border-[#2a2a2a] bg-[#161616] px-4 py-2.5 text-xs text-white flex items-center justify-between gap-3">
          <StatusDot
            tone="accent"
            label="Recovered unsynchronized session state from local IndexedDB"
          />
          <span className="font-mono text-[#6e6e73] tabular-nums">
            {pendingQueueCount} queued
          </span>
        </div>
      )}

      {snapshotNotice && (
        <div className="rounded-2xl border border-[#4cc38a]/30 bg-[#4cc38a]/10 px-4 py-2.5 text-xs text-[#4cc38a]">
          {snapshotNotice}
        </div>
      )}

      {activeConflict && (
        <div className="rounded-2xl border border-[#e5484d]/40 bg-[#161616] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5 text-xs">
            <p className="font-medium text-[#e5484d]">
              Sync conflict at server rev {activeConflict.serverRevision}
            </p>
            <p className="text-[#a8a8a8]">
              Conflicting keys: {activeConflict.conflictingFields.join(", ")}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="dark-secondary"
              size="sm"
              onClick={() => handleQuickResolveConflict("keep_local")}
            >
              Keep local
            </Button>
            <Button
              type="button"
              variant="dark-secondary"
              size="sm"
              onClick={() => handleQuickResolveConflict("keep_server")}
            >
              Keep server
            </Button>
            <Link
              href="/dashboard/conflicts"
              className="inline-flex h-8 items-center whitespace-nowrap shrink-0 rounded-full bg-white px-3 sm:px-3.5 text-[11px] sm:text-xs font-medium text-[#0a0a0a]"
            >
              Inspect merge
            </Link>
          </div>
        </div>
      )}

      {uiState.activeTab === "preview" && (
        <div className="rounded-2xl border border-[#2a2a2a] bg-[#161616] px-4 py-2.5 text-xs text-[#a8a8a8] flex flex-wrap items-center justify-between gap-3">
          <span>
            Preview mode is read-only. Switch to Builder to edit widgets and layout.
          </span>
          <Button
            type="button"
            variant="dark-primary"
            size="sm"
            onClick={() => setActiveTab("canvas")}
          >
            Switch to Builder
          </Button>
        </div>
      )}

      {/* Main Body */}
      {uiState.activeTab === "data" ? (
        <div className="rounded-2xl border border-[#2a2a2a] bg-[#161616] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-white">
              Live captured state payload
            </h2>
            <span className="font-mono text-xs text-[#6e6e73]">
              status: {syncStatus}
            </span>
          </div>
          <pre className="max-h-96 overflow-auto rounded-xl border border-[#2a2a2a] bg-[#0a0a0a] p-4 text-xs font-mono text-[#a8a8a8]">
            {JSON.stringify({ revision, widgets, uiState }, null, 2)}
          </pre>
        </div>
      ) : uiState.activeTab === "history" ? (
        <div className="rounded-2xl border border-[#2a2a2a] bg-[#161616] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-white">
              Workspace snapshots
            </h2>
            <Button
              type="button"
              variant="dark-primary"
              size="sm"
              onClick={handleForceSaveAndSnapshot}
            >
              <Camera className="h-3.5 w-3.5" strokeWidth={1.5} />
              Create snapshot
            </Button>
          </div>

          {historyItems.length === 0 ? (
            <p className="text-xs text-[#6e6e73] py-6 text-center">
              No snapshots recorded yet
            </p>
          ) : (
            <div className="divide-y divide-[#2a2a2a]">
              {historyItems.map((item) => (
                <div
                  key={item.id}
                  className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium text-white">
                        {item.label}
                      </span>
                      <span className="font-mono text-xs text-[#6e6e73] tabular-nums">
                        rev {item.revision}
                      </span>
                    </div>
                    <p className="text-xs text-[#6e6e73] tabular-nums">
                      {new Date(item.createdAt).toLocaleString()} &middot;{" "}
                      {item.statePayload?.widgets?.length ?? 0} widgets
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="dark-secondary"
                    size="sm"
                    onClick={() => handleRestoreSnapshot(item.id)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Restore
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {uiState.activeTab === "canvas" && uiState.openPanels.palette && (
            <aside className="lg:col-span-2 rounded-2xl border border-[#2a2a2a] bg-[#161616] p-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] space-y-2.5">
              <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#6e6e73] px-1">
                Add widget
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5">
                {WIDGET_PALETTE.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => addWidget(item.type)}
                      className="flex h-9 items-center gap-2.5 rounded-xl border border-[#2a2a2a] bg-[#0a0a0a] px-3 text-left text-xs font-medium text-white transition-colors duration-150 hover:border-[#3a3a3c] hover:bg-[#1f1f1f] cursor-pointer"
                    >
                      <span className="flex w-4 shrink-0 items-center justify-center">
                        <Icon
                          className="h-4 w-4 text-[#8e8e93]"
                          strokeWidth={1.5}
                        />
                      </span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </aside>
          )}

          <div
            className={cn(
              "relative overflow-hidden rounded-2xl border border-[#2a2a2a] bg-[#0a0a0a] p-4",
              uiState.activeTab === "preview"
                ? "lg:col-span-12"
                : uiState.openPanels.palette && uiState.openPanels.inspector
                  ? "lg:col-span-7"
                  : uiState.openPanels.palette || uiState.openPanels.inspector
                    ? "lg:col-span-9"
                    : "lg:col-span-12"
            )}
          >
            <MagneticDotGrid surface="dark" spacing={24} magnetRadius={160} magnetStrength={0.35} />
            <div className="relative z-10">
            {widgets.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#2a2a2a] bg-[#161616] p-12 text-center space-y-2">
                <p className="text-sm font-medium text-white">
                  Canvas is empty
                </p>
                <p className="text-xs text-[#6e6e73] max-w-md mx-auto">
                  Add any widget from the left palette to start building. All
                  changes are captured automatically.
                </p>
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={widgets.map((w) => w.id)}
                  strategy={rectSortingStrategy}
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {widgets.map((widget) => (
                      <SortableWidgetCard
                        key={widget.id}
                        widget={widget}
                        readOnly={uiState.activeTab === "preview"}
                        isSelected={uiState.selectedWidgetId === widget.id}
                        onSelect={() => selectWidget(widget.id)}
                        onConfigure={() => {
                          selectWidget(widget.id);
                          if (!uiState.openPanels.inspector) {
                            togglePanel("inspector");
                          }
                        }}
                        onUpdateConfig={(patchConfig) =>
                          updateWidget(widget.id, { config: patchConfig })
                        }
                        onCycleSpan={() =>
                          updateWidget(widget.id, {
                            colSpan:
                              widget.colSpan === 1
                                ? 2
                                : widget.colSpan === 2
                                  ? 3
                                  : 1,
                          })
                        }
                        onRemove={() => removeWidget(widget.id)}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}
            </div>
          </div>

          {uiState.activeTab === "canvas" && uiState.openPanels.inspector && (
            <div className="lg:col-span-3">
              <WidgetInspector
                widget={selectedWidget}
                uiState={uiState}
                onUpdateWidget={updateWidget}
                onSetWorkflowStage={setWorkflowStage}
                onSetUnsavedInput={setUnsavedInput}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
