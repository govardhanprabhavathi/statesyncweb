"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { GitMerge } from "lucide-react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { Button } from "@/components/ui/Button";
import {
  EmptyPanel,
  PageHeader,
  StatusDot,
  SurfaceCard,
} from "@/components/ui/ConsolePrimitives";
import { CardGridSkeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils";
import { syncClientService } from "@/services/syncClientService";
import { workspaceService } from "@/services/workspaceService";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { ConflictRecordItem, WidgetItem } from "@/types/workspace";

function ConflictsContent() {
  const router = useRouter();
  const [conflicts, setConflicts] = useState<ConflictRecordItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [fieldChoices, setFieldChoices] = useState<
    Record<string, Record<string, "local" | "server">>
  >({});

  const loadConflicts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await workspaceService.listConflicts();
      setConflicts(res.conflicts);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    workspaceService
      .listConflicts()
      .then((res) => {
        if (active) setConflicts(res.conflicts);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const getChoice = (conflictId: string, key: string): "local" | "server" => {
    return fieldChoices[conflictId]?.[key] ?? "local";
  };

  const setChoice = (
    conflictId: string,
    key: string,
    side: "local" | "server"
  ) => {
    setFieldChoices((prev) => ({
      ...prev,
      [conflictId]: {
        ...(prev[conflictId] ?? {}),
        [key]: side,
      },
    }));
  };

  const handleResolve = async (
    conflict: ConflictRecordItem,
    strategy: "keep_local" | "keep_server" | "field_merge"
  ) => {
    setResolvingId(conflict.id);
    try {
      let mergedState:
        | {
            widgets: WidgetItem[];
            uiState: ConflictRecordItem["localState"]["uiState"];
          }
        | undefined;

      if (strategy === "field_merge") {
        const localMap = new Map(
          conflict.localState.widgets.map((w) => [w.id, w])
        );
        const serverMap = new Map(
          conflict.serverState.widgets.map((w) => [w.id, w])
        );
        const allIds = Array.from(
          new Set([...serverMap.keys(), ...localMap.keys()])
        );

        const mergedWidgets: WidgetItem[] = [];
        for (const id of allIds) {
          const choice = getChoice(conflict.id, `widget:${id}`);
          const chosen =
            choice === "local" ? localMap.get(id) : serverMap.get(id);
          if (chosen) mergedWidgets.push(chosen);
        }

        const stageChoice = getChoice(conflict.id, "ui.workflowStage");
        mergedState = {
          widgets: mergedWidgets.sort((a, b) => a.order - b.order),
          uiState: {
            ...conflict.serverState.uiState,
            workflowStage:
              stageChoice === "local"
                ? conflict.localState.uiState.workflowStage
                : conflict.serverState.uiState.workflowStage,
            unsavedInputs: {
              ...conflict.serverState.uiState.unsavedInputs,
              ...conflict.localState.uiState.unsavedInputs,
            },
          },
        };
      }

      await workspaceService.resolveConflict(conflict.id, {
        strategy,
        mergedState,
      });

      const wsId =
        typeof conflict.workspaceId === "string"
          ? conflict.workspaceId
          : conflict.workspaceId?._id;
      if (wsId) {
        await syncClientService.clearWorkspaceConflicts(wsId);
        syncClientService.notifyConflictResolved(wsId);
      }
      useWorkspaceStore.getState().setActiveConflict(null);
      await loadConflicts();

      if (wsId) {
        router.push(`/dashboard/workspaces/${wsId}`);
      }
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Conflict resolution"
        description="Compare diverging revisions side by side, preserve both versions, and merge conflicting fields"
      />

      {loading ? (
        <CardGridSkeleton count={2} columns="grid-cols-1 lg:grid-cols-2" />
      ) : conflicts.length === 0 ? (
        <EmptyPanel
          title="No synchronization conflicts"
          description="All device revisions are aligned with zero overlapping concurrent edits"
        />
      ) : (
        <div className="space-y-5">
          {conflicts.map((conflict) => {
            const wsName =
              typeof conflict.workspaceId === "object" &&
              conflict.workspaceId !== null
                ? conflict.workspaceId.name
                : "Workspace";
            const isOpen = conflict.status === "open";

            return (
              <SurfaceCard
                key={conflict.id}
                className={cn(
                  "space-y-4",
                  isOpen ? "border-[#e5484d]/40" : ""
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2a2a2a] pb-3.5">
                  <div className="space-y-0.5">
                    <h2 className="text-sm font-medium text-white">
                      {wsName} &middot; {conflict.deviceName}
                    </h2>
                    <p className="text-xs text-[#6e6e73] tabular-nums">
                      Base rev {conflict.baseRevision} vs server rev{" "}
                      {conflict.serverRevision} &middot;{" "}
                      {new Date(conflict.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <StatusDot
                    tone={isOpen ? "negative" : "positive"}
                    label={
                      isOpen
                        ? "Open conflict"
                        : `Resolved (${conflict.resolutionStrategy})`
                    }
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-[#6e6e73]">Conflicting keys:</span>
                  {conflict.conflictingFields.map((field) => (
                    <span
                      key={field}
                      className="rounded-full border border-[#2a2a2a] bg-[#0a0a0a] px-2.5 py-0.5 font-mono text-xs text-[#e5484d]"
                    >
                      {field}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-[#2a2a2a] bg-[#0a0a0a] p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#3b82f6]">
                        Local ({conflict.deviceName})
                      </span>
                      <span className="text-[#6e6e73] tabular-nums">
                        {conflict.localState.widgets.length} widgets &middot;{" "}
                        {conflict.localState.uiState.workflowStage}
                      </span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-[#a8a8a8]">
                      {conflict.localState.widgets.map((w) => (
                        <li
                          key={w.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#2a2a2a] bg-[#161616] px-3 py-2"
                        >
                          <span className="min-w-0 truncate text-white">
                            {w.title} ({w.type})
                          </span>
                          {isOpen && (
                            <button
                              type="button"
                              onClick={() =>
                                setChoice(conflict.id, `widget:${w.id}`, "local")
                              }
                              className={cn(
                                "whitespace-nowrap shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium cursor-pointer",
                                getChoice(conflict.id, `widget:${w.id}`) ===
                                  "local"
                                  ? "bg-white text-[#0a0a0a]"
                                  : "bg-[#1f1f1f] text-[#8e8e93]"
                              )}
                            >
                              Pick local
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-[#2a2a2a] bg-[#0a0a0a] p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#4cc38a]">
                        Server (rev {conflict.serverRevision})
                      </span>
                      <span className="text-[#6e6e73] tabular-nums">
                        {conflict.serverState.widgets.length} widgets &middot;{" "}
                        {conflict.serverState.uiState.workflowStage}
                      </span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-[#a8a8a8]">
                      {conflict.serverState.widgets.map((w) => (
                        <li
                          key={w.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#2a2a2a] bg-[#161616] px-3 py-2"
                        >
                          <span className="min-w-0 truncate text-white">
                            {w.title} ({w.type})
                          </span>
                          {isOpen && (
                            <button
                              type="button"
                              onClick={() =>
                                setChoice(
                                  conflict.id,
                                  `widget:${w.id}`,
                                  "server"
                                )
                              }
                              className={cn(
                                "whitespace-nowrap shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium cursor-pointer",
                                getChoice(conflict.id, `widget:${w.id}`) ===
                                  "server"
                                  ? "bg-[#4cc38a] text-[#0a0a0a]"
                                  : "bg-[#1f1f1f] text-[#8e8e93]"
                              )}
                            >
                              Pick server
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {isOpen && (
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#2a2a2a]">
                    <Button
                      type="button"
                      variant="dark-secondary"
                      size="sm"
                      disabled={resolvingId === conflict.id}
                      onClick={() => void handleResolve(conflict, "keep_local")}
                    >
                      Keep local
                    </Button>
                    <Button
                      type="button"
                      variant="dark-secondary"
                      size="sm"
                      disabled={resolvingId === conflict.id}
                      onClick={() => void handleResolve(conflict, "keep_server")}
                    >
                      Keep server
                    </Button>
                    <Button
                      type="button"
                      variant="dark-primary"
                      size="sm"
                      disabled={resolvingId === conflict.id}
                      onClick={() => void handleResolve(conflict, "field_merge")}
                    >
                      <GitMerge className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Apply field merge
                    </Button>
                  </div>
                )}
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function ConflictsPage() {
  return (
    <AuthenticatedShell>
      <ConflictsContent />
    </AuthenticatedShell>
  );
}
