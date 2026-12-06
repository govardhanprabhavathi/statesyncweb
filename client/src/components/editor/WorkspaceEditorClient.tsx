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
        <div className="h-14 rounded-xl bg-[#19191b] border border-white/[0.08]" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-64 rounded-xl bg-[#19191b] border border-white/[0.08]" />
          <div className="h-64 rounded-xl bg-[#19191b] border border-white/[0.08] md:col-span-2" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-[#e5484d]/30 bg-[#e5484d]/10 p-6 text-center space-y-3">
        <p className="text-sm font-medium text-[#e5484d]">{loadError}</p>
        <Link
          href="/dashboard/workspaces"
          className="inline-flex h-9 items-center gap-2 rounded-lg border border-white/[0.08] bg-[#19191b] px-4 text-xs font-medium text-[#ededed]"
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
      <div className="rounded-xl border border-white/[0.08] bg-[#19191b] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href="/dashboard/workspaces"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141415] text-[#a1a1a6] hover:text-[#ededed]"
            aria-label="Back to workspaces"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h1 className="text-sm font-medium text-[#ededed] truncate">
                {workspaceName}
              </h1>
              <span className="font-mono text-xs text-[#85858b] tabular-nums">
                rev {revision}
              </span>
            </div>
            <p className="text-xs text-[#85858b] tabular-nums">
              <span className="capitalize">{uiState.workflowStage}</span> &middot;{" "}
              {uiState.scrollY}px scroll
            </p>
          </div>
        </div>

        {/* Center Tabs */}
        <div className="flex items-center rounded-lg border border-white/[0.08] bg-[#141415] p-1 text-xs">
          {(
            [
              { id: "canvas", label: "Builder", icon: LayoutGrid },
              { id: "preview", label: "Preview", icon: Eye },
              { id: "data", label: "Captured state", icon: FileText },
              { id: "history", label: "Snapshots", icon: History },
            ] as Array<{
              id: EditorTab;
              label: string;
              icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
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
                  "inline-flex h-7 items-center gap-1.5 rounded-md px-2.5 font-medium transition-colors duration-150 cursor-pointer",
                  uiState.activeTab === tab.id
                    ? "bg-[#232325] text-[#ededed]"
                    : "text-[#85858b] hover:text-[#ededed]"
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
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
            title="Toggle widget palette"
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer",
              uiState.openPanels.palette
                ? "border-[#3b82f6]/50 bg-[#232325] text-[#ededed]"
                : "border-white/[0.08] bg-[#141415] text-[#85858b]"
            )}
          >
            <PanelLeft className="h-4 w-4" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={() => togglePanel("inspector")}
            title="Toggle properties panel"
            className={cn(
              "inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer",
              uiState.openPanels.inspector
                ? "border-[#3b82f6]/50 bg-[#232325] text-[#ededed]"
                : "border-white/[0.08] bg-[#141415] text-[#85858b]"
            )}
          >
            <PanelRight className="h-4 w-4" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={undo}
            disabled={past.length === 0}
            aria-label="Undo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141415] text-[#a1a1a6] hover:text-[#ededed] disabled:opacity-40 cursor-pointer"
          >
            <Undo2 className="h-4 w-4" strokeWidth={1.5} />
          </button>

          <button
            type="button"
            onClick={redo}
            disabled={future.length === 0}
            aria-label="Redo"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#141415] text-[#a1a1a6] hover:text-[#ededed] disabled:opacity-40 cursor-pointer"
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
        <div className="rounded-xl border border-white/[0.08] bg-[#19191b] px-4 py-2.5 text-xs text-[#ededed] flex items-center justify-between gap-3">
          <StatusDot
            tone="accent"
            label="Recovered unsynchronized session state from local IndexedDB"
          />
          <span className="font-mono text-[#85858b] tabular-nums">
            {pendingQueueCount} queued
          </span>
        </div>
      )}

      {snapshotNotice && (
        <div className="rounded-xl border border-[#4cc38a]/30 bg-[#4cc38a]/10 px-4 py-2.5 text-xs text-[#4cc38a]">
          {snapshotNotice}
        </div>
      )}

      {activeConflict && (
        <div className="rounded-xl border border-[#e5484d]/40 bg-[#19191b] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5 text-xs">
            <p className="font-medium text-[#e5484d]">
              Sync conflict at server rev {activeConflict.serverRevision}
            </p>
            <p className="text-[#a1a1a6]">
              Conflicting keys: {activeConflict.conflictingFields.join(", ")}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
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
              className="inline-flex h-8 items-center rounded-lg bg-[#ededed] px-3 text-xs font-medium text-[#141415]"
            >
              Inspect merge
            </Link>
          </div>
        </div>
      )}

      {/* Main Body */}
      {uiState.activeTab === "data" ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#19191b] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[#ededed]">
              Live captured state payload
            </h2>
            <span className="font-mono text-xs text-[#85858b]">
              status: {syncStatus}
            </span>
          </div>
          <pre className="max-h-96 overflow-auto rounded-lg border border-white/[0.08] bg-[#141415] p-4 text-xs font-mono text-[#a1a1a6]">
            {JSON.stringify({ revision, widgets, uiState }, null, 2)}
          </pre>
        </div>
      ) : uiState.activeTab === "history" ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#19191b] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-[#ededed]">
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
            <p className="text-xs text-[#85858b] py-6 text-center">
              No snapshots recorded yet
            </p>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {historyItems.map((item) => (
                <div
                  key={item.id}
                  className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium text-[#ededed]">
                        {item.label}
                      </span>
                      <span className="font-mono text-xs text-[#85858b] tabular-nums">
                        rev {item.revision}
                      </span>
                    </div>
                    <p className="text-xs text-[#85858b] tabular-nums">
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
            <aside className="lg:col-span-2 rounded-xl border border-white/[0.08] bg-[#19191b] p-3.5 space-y-2.5">
              <p className="text-xs font-medium text-[#85858b] px-1">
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
                      className="flex h-9 items-center gap-2.5 rounded-lg border border-white/[0.08] bg-[#141415] px-3 text-left text-xs font-medium text-[#ededed] transition-colors duration-150 hover:bg-[#232325] cursor-pointer"
                    >
                      <span className="flex w-4 shrink-0 items-center justify-center">
                        <Icon
                          className="h-4 w-4 text-[#85858b]"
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
              <div className="rounded-xl border border-dashed border-white/[0.08] bg-[#19191b] p-12 text-center space-y-2">
                <p className="text-sm font-medium text-[#ededed]">
                  Canvas is empty
                </p>
                <p className="text-xs text-[#85858b] max-w-md mx-auto">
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
