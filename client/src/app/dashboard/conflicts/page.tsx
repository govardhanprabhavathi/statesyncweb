"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  GitCompareArrows,
  GitMerge,
} from "lucide-react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { cn } from "@/lib/utils";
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

  const getChoice = (
    conflictId: string,
    key: string
  ): "local" | "server" => {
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
        | { widgets: WidgetItem[]; uiState: ConflictRecordItem["localState"]["uiState"] }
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

      useWorkspaceStore.getState().setActiveConflict(null);
      await loadConflicts();

      const wsId =
        typeof conflict.workspaceId === "string"
          ? conflict.workspaceId
          : conflict.workspaceId?._id;
      if (wsId) {
        router.push(`/dashboard/workspaces/${wsId}`);
      }
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Conflict Resolution
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Compare diverging revisions side by side, preserve both versions, and
          merge or resolve conflicting fields cleanly.
        </p>
      </div>

      {loading ? (
        <div className="h-48 rounded-xl border border-slate-800 bg-[#0b111d] animate-pulse" />
      ) : conflicts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#0b111d] p-12 text-center space-y-2">
          <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto" />
          <p className="text-sm font-semibold text-white">
            No synchronization conflicts
          </p>
          <p className="text-xs text-slate-400">
            All device states are synchronized without diverging concurrent
            edits.
          </p>
        </div>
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
              <div
                key={conflict.id}
                className={cn(
                  "rounded-xl border bg-[#0b111d] p-5 space-y-4",
                  isOpen ? "border-red-500/40" : "border-slate-800/80"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
                  <div className="flex items-center gap-2.5">
                    {isOpen ? (
                      <AlertTriangle className="h-5 w-5 text-red-400" />
                    ) : (
                      <GitCompareArrows className="h-5 w-5 text-emerald-400" />
                    )}
                    <div>
                      <h2 className="text-sm font-semibold text-white">
                        {wsName} &middot; {conflict.deviceName}
                      </h2>
                      <p className="text-xs text-slate-400">
                        Base rev {conflict.baseRevision} vs Server rev{" "}
                        {conflict.serverRevision} &middot;{" "}
                        {new Date(conflict.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                      isOpen
                        ? "bg-red-500/15 text-red-300 border border-red-500/30"
                        : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    )}
                  >
                    {isOpen
                      ? "Open Conflict"
                      : `Resolved (${conflict.resolutionStrategy})`}
                  </span>
                </div>

                {/* Conflicting Fields */}
                <div className="flex flex-wrap gap-2 text-xs">
                  <span className="text-slate-400">Conflicting keys:</span>
                  {conflict.conflictingFields.map((field) => (
                    <span
                      key={field}
                      className="rounded bg-red-500/10 border border-red-500/30 px-2 py-0.5 font-mono text-[11px] text-red-300"
                    >
                      {field}
                    </span>
                  ))}
                </div>

                {/* Side by Side Diff */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="rounded-lg border border-slate-800 bg-[#080c14] p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-blue-400">
                        Local Device Version ({conflict.deviceName})
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {conflict.localState.widgets.length} widgets &middot;{" "}
                        {conflict.localState.uiState.workflowStage}
                      </span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {conflict.localState.widgets.map((w) => (
                        <li
                          key={w.id}
                          className="flex items-center justify-between rounded border border-slate-800/80 px-2.5 py-1.5"
                        >
                          <span className="truncate">
                            {w.title} ({w.type})
                          </span>
                          {isOpen && (
                            <button
                              type="button"
                              onClick={() =>
                                setChoice(conflict.id, `widget:${w.id}`, "local")
                              }
                              className={cn(
                                "rounded px-2 py-0.5 text-[10px] cursor-pointer",
                                getChoice(conflict.id, `widget:${w.id}`) ===
                                  "local"
                                  ? "bg-blue-600 text-white"
                                  : "bg-slate-800 text-slate-400"
                              )}
                            >
                              Pick Local
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-lg border border-slate-800 bg-[#080c14] p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-400">
                        Server Version (rev {conflict.serverRevision})
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {conflict.serverState.widgets.length} widgets &middot;{" "}
                        {conflict.serverState.uiState.workflowStage}
                      </span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {conflict.serverState.widgets.map((w) => (
                        <li
                          key={w.id}
                          className="flex items-center justify-between rounded border border-slate-800/80 px-2.5 py-1.5"
                        >
                          <span className="truncate">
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
                                "rounded px-2 py-0.5 text-[10px] cursor-pointer",
                                getChoice(conflict.id, `widget:${w.id}`) ===
                                  "server"
                                  ? "bg-emerald-600 text-white"
                                  : "bg-slate-800 text-slate-400"
                              )}
                            >
                              Pick Server
                            </button>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {isOpen && (
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-800">
                    <button
                      type="button"
                      disabled={resolvingId === conflict.id}
                      onClick={() => void handleResolve(conflict, "keep_local")}
                      className="rounded-lg border border-blue-500/40 bg-blue-500/15 px-3.5 py-2 text-xs font-medium text-blue-200 hover:bg-blue-500/25 cursor-pointer"
                    >
                      Keep Local Version
                    </button>
                    <button
                      type="button"
                      disabled={resolvingId === conflict.id}
                      onClick={() => void handleResolve(conflict, "keep_server")}
                      className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-medium text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                    >
                      Keep Server Version
                    </button>
                    <button
                      type="button"
                      disabled={resolvingId === conflict.id}
                      onClick={() => void handleResolve(conflict, "field_merge")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
                    >
                      <GitMerge className="h-3.5 w-3.5" />
                      Apply Custom Field Merge
                    </button>
                  </div>
                )}
              </div>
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
