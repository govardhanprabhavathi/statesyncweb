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
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Calculator,
  Camera,
  CheckCircle2,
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
  Save,
  Table2,
  Undo2,
} from "lucide-react";
import { SortableWidgetCard } from "@/components/editor/SortableWidgetCard";
import { WidgetInspector } from "@/components/editor/WidgetInspector";
import { getOrCreateLocalDevice } from "@/database/db";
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
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { type: "text", label: "Text Note", icon: FileText },
  { type: "bar", label: "Bar Chart", icon: BarChart3 },
  { type: "line", label: "Line Chart", icon: LineChart },
  { type: "pie", label: "Pie Chart", icon: PieChart },
  { type: "table", label: "Data Table", icon: Table2 },
  { type: "calculator", label: "Calculator", icon: Calculator },
  { type: "task", label: "Tasks", icon: CheckSquare },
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
          activeConflict: res.openConflicts?.[0] ?? null,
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

    return () => {
      active = false;
      stopCapture();
      syncClientService.leaveWorkspace(workspaceId);
    };
  }, [workspaceId, user, loadWorkspace, fetchHistory]);

  // Restore scroll position once after load
  useEffect(() => {
    if (!loading && !scrollRestoredRef.current && uiState.scrollY > 0) {
      scrollRestoredRef.current = true;
      requestAnimationFrame(() => {
        window.scrollTo({ top: uiState.scrollY, behavior: "instant" });
      });
    }
  }, [loading, uiState.scrollY]);

  // Capture scroll position with light throttling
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
    return (
      <div className="space-y-4">
        <div className="h-14 rounded-xl bg-slate-900 border border-slate-800 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-64 rounded-xl bg-slate-900 border border-slate-800 animate-pulse" />
          <div className="h-64 rounded-xl bg-slate-900 border border-slate-800 animate-pulse md:col-span-2" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-red-300">{loadError}</p>
        <Link
          href="/dashboard/workspaces"
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 border border-slate-700 px-4 py-2 text-xs font-medium text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Workspaces
        </Link>
      </div>
    );
  }

  const selectedWidget =
    widgets.find((w) => w.id === uiState.selectedWidgetId) ?? null;

  return (
    <div className="space-y-4">
      {/* Editor Top Bar */}
      <div className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/dashboard/workspaces"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:text-white"
            aria-label="Back to workspaces"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-white truncate">
                {workspaceName}
              </h1>
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-blue-400">
                rev {revision}
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              Stage:{" "}
              <span className="capitalize text-slate-200 font-medium">
                {uiState.workflowStage}
              </span>{" "}
              &middot; Scroll {uiState.scrollY}px
            </p>
          </div>
        </div>

        {/* Center Tabs */}
        <div className="flex items-center rounded-lg border border-slate-800 bg-[#080c14] p-1 text-xs">
          {(
            [
              { id: "canvas", label: "Builder", icon: LayoutGrid },
              { id: "preview", label: "Preview", icon: Eye },
              { id: "data", label: "Captured State", icon: FileText },
              { id: "history", label: "Snapshots", icon: History },
            ] as Array<{
              id: EditorTab;
              label: string;
              icon: React.ComponentType<{ className?: string }>;
            }>
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === "history") void fetchHistory();
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition-colors cursor-pointer",
                  uiState.activeTab === tab.id
                    ? "bg-blue-600 text-white"
                    : "text-slate-400 hover:text-white"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => togglePanel("palette")}
            title="Toggle Widget Palette"
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs cursor-pointer",
              uiState.openPanels.palette
                ? "border-blue-500/40 bg-blue-500/10 text-blue-300"
                : "border-slate-800 bg-slate-900 text-slate-400"
            )}
          >
            <PanelLeft className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => togglePanel("inspector")}
            title="Toggle Inspector Panel"
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs cursor-pointer",
              uiState.openPanels.inspector
                ? "border-blue-500/40 bg-blue-500/10 text-blue-300"
                : "border-slate-800 bg-slate-900 text-slate-400"
            )}
          >
            <PanelRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={undo}
            disabled={past.length === 0}
            aria-label="Undo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={redo}
            disabled={future.length === 0}
            aria-label="Redo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleForceSaveAndSnapshot}
            disabled={snapshotSaving}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-blue-600 px-3 text-xs font-medium text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
          >
            {snapshotSaving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Camera className="h-3.5 w-3.5" />
            )}
            Snapshot
          </button>
        </div>
      </div>

      {/* Notices: Recovery, Snapshot, or Conflict */}
      {recoveredFromLocal && (
        <div className="rounded-xl border border-blue-500/40 bg-blue-500/10 px-4 py-2.5 text-xs text-blue-200 flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-blue-400 shrink-0" />
            Recovered unsynchronized session state from local IndexedDB
            persistence.
          </span>
          <span className="font-mono text-blue-300">
            {pendingQueueCount} queued op(s)
          </span>
        </div>
      )}

      {snapshotNotice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
          <Save className="h-4 w-4 text-emerald-400 shrink-0" />
          {snapshotNotice}
        </div>
      )}

      {activeConflict && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-red-200">
            <AlertTriangle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">
                Sync conflict detected (server rev {activeConflict.serverRevision})
              </p>
              <p className="mt-0.5 text-red-200/80">
                Conflicting fields:{" "}
                {activeConflict.conflictingFields.join(", ")}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleQuickResolveConflict("keep_local")}
              className="rounded-lg border border-red-400/40 bg-red-500/20 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-500/30 cursor-pointer"
            >
              Keep Local
            </button>
            <button
              type="button"
              onClick={() => handleQuickResolveConflict("keep_server")}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              Keep Server
            </button>
            <Link
              href="/dashboard/conflicts"
              className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500"
            >
              Inspect Merge
            </Link>
          </div>
        </div>
      )}

      {/* Main Editor Body */}
      {uiState.activeTab === "data" ? (
        <div className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              Live Captured State Payload (Zustand + IndexedDB)
            </h2>
            <span className="text-xs font-mono text-slate-400">
              status: {syncStatus}
            </span>
          </div>
          <pre className="max-h-[540px] overflow-auto rounded-lg border border-slate-800 bg-[#080c14] p-4 text-xs font-mono text-blue-200">
            {JSON.stringify({ revision, widgets, uiState }, null, 2)}
          </pre>
        </div>
      ) : uiState.activeTab === "history" ? (
        <div className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">
              Workspace Snapshots
            </h2>
            <button
              type="button"
              onClick={handleForceSaveAndSnapshot}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500 cursor-pointer"
            >
              <Camera className="h-3.5 w-3.5" />
              Create Snapshot
            </button>
          </div>

          {historyItems.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              No snapshots recorded yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {historyItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#080c14] p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-white">
                        {item.label}
                      </span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-blue-400">
                        rev {item.revision}
                      </span>
                      <span className="rounded bg-slate-900 border border-slate-800 px-2 py-0.5 text-[10px] uppercase text-slate-400">
                        {item.snapshotType}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {new Date(item.createdAt).toLocaleString()} &middot;{" "}
                      {item.statePayload?.widgets?.length ?? 0} widget(s)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRestoreSnapshot(item.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500/50 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Widget Palette */}
          {uiState.activeTab === "canvas" && uiState.openPanels.palette && (
            <aside className="lg:col-span-2 rounded-xl border border-slate-800/80 bg-[#0b111d] p-3.5 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-1">
                Add Widget
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5">
                {WIDGET_PALETTE.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => addWidget(item.type)}
                      className="flex items-center gap-2.5 rounded-lg border border-slate-800 bg-[#080c14] px-3 py-2 text-left text-xs font-medium text-slate-200 transition-colors hover:border-blue-500/50 hover:bg-slate-900 cursor-pointer"
                    >
                      <Icon className="h-4 w-4 text-blue-400 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </aside>
          )}

          {/* Center Dashboard Grid */}
          <div
            className={cn(
              uiState.activeTab === "preview"
                ? "lg:col-span-12"
                : uiState.openPanels.palette && uiState.openPanels.inspector
                  ? "lg:col-span-7"
                  : uiState.openPanels.palette || uiState.openPanels.inspector
                    ? "lg:col-span-9"
                    : "lg:col-span-12"
            )}
          >
            {widgets.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 bg-[#0b111d] p-12 text-center space-y-3">
                <p className="text-sm font-semibold text-white">
                  Your dashboard canvas is empty
                </p>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  Choose any widget from the palette (Text, Bar, Line, Pie,
                  Table, Calculator, or Tasks) to begin building. All changes are
                  captured automatically.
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

          {/* Right Inspector Panel */}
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
