"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { History, RotateCcw } from "lucide-react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { cn } from "@/lib/utils";
import { workspaceService } from "@/services/workspaceService";
import type {
  StateHistoryItem,
  SyncOperationItem,
  WorkspaceSummary,
} from "@/types/workspace";

function HistoryContent() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [selectedWs, setSelectedWs] = useState<string>("");
  const [snapshots, setSnapshots] = useState<StateHistoryItem[]>([]);
  const [operations, setOperations] = useState<SyncOperationItem[]>([]);
  const [tab, setTab] = useState<"snapshots" | "operations">("snapshots");
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async (wsFilter?: string) => {
    setLoading(true);
    try {
      const [wsRes, histRes] = await Promise.all([
        workspaceService.listWorkspaces(),
        workspaceService.listGlobalHistory(wsFilter || undefined),
      ]);
      setWorkspaces(wsRes.workspaces);
      setSnapshots(histRes.snapshots);
      setOperations(histRes.operations);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleWorkspaceFilterChange = (val: string) => {
    setSelectedWs(val);
    void loadHistory(val);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      workspaceService.listWorkspaces(),
      workspaceService.listGlobalHistory(undefined),
    ])
      .then(([wsRes, histRes]) => {
        if (!active) return;
        setWorkspaces(wsRes.workspaces);
        setSnapshots(histRes.snapshots);
        setOperations(histRes.operations);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRestore = async (snap: StateHistoryItem) => {
    const wsId =
      typeof snap.workspaceId === "string"
        ? snap.workspaceId
        : snap.workspaceId?._id;
    if (!wsId) return;
    await workspaceService.restoreSnapshot(wsId, snap.id);
    router.push(`/dashboard/workspaces/${wsId}`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Version History &amp; Audit Log
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Inspect every state snapshot, revision increment, and sync
            operation across workspaces.
          </p>
        </div>

        <select
          value={selectedWs}
          onChange={(e) => handleWorkspaceFilterChange(e.target.value)}
          aria-label="Filter by workspace"
          className="rounded-lg border border-slate-800 bg-[#0b111d] px-3 py-2 text-xs text-white focus:border-blue-500 focus:outline-none"
        >
          <option value="">All Workspaces</option>
          {workspaces.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("snapshots")}
          className={cn(
            "rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer",
            tab === "snapshots"
              ? "bg-blue-600 text-white"
              : "border border-slate-800 bg-[#0b111d] text-slate-400 hover:text-white"
          )}
        >
          State Snapshots ({snapshots.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("operations")}
          className={cn(
            "rounded-lg px-3.5 py-2 text-xs font-medium cursor-pointer",
            tab === "operations"
              ? "bg-blue-600 text-white"
              : "border border-slate-800 bg-[#0b111d] text-slate-400 hover:text-white"
          )}
        >
          Sync Operations ({operations.length})
        </button>
      </div>

      {loading ? (
        <div className="h-48 rounded-xl border border-slate-800 bg-[#0b111d] animate-pulse" />
      ) : tab === "snapshots" ? (
        snapshots.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 bg-[#0b111d] p-10 text-center text-sm text-slate-400">
            <History className="h-7 w-7 mx-auto mb-2 text-slate-500" />
            No state snapshots recorded yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {snapshots.map((snap) => {
              const wsName =
                typeof snap.workspaceId === "object" && snap.workspaceId !== null
                  ? snap.workspaceId.name
                  : "Workspace";
              return (
                <div
                  key={snap.id}
                  className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-blue-400">
                        {wsName}
                      </span>
                      <span className="text-sm font-medium text-white">
                        {snap.label}
                      </span>
                      <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                        rev {snap.revision}
                      </span>
                      <span className="rounded bg-[#080c14] border border-slate-800 px-2 py-0.5 text-[10px] uppercase text-slate-400">
                        {snap.snapshotType}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {new Date(snap.createdAt).toLocaleString()} &middot;{" "}
                      {snap.deviceName || "Server"} &middot;{" "}
                      {snap.statePayload?.widgets?.length ?? 0} widget(s)
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleRestore(snap)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500/50 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore
                  </button>
                </div>
              );
            })}
          </div>
        )
      ) : operations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#0b111d] p-10 text-center text-sm text-slate-400">
          No sync operations recorded yet.
        </div>
      ) : (
        <div className="rounded-xl border border-slate-800/80 bg-[#0b111d] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-[#080c14] text-slate-400">
              <tr>
                <th className="px-4 py-3 font-semibold">Workspace</th>
                <th className="px-4 py-3 font-semibold">Type</th>
                <th className="px-4 py-3 font-semibold">Revisions</th>
                <th className="px-4 py-3 font-semibold">Changed Keys</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {operations.map((op) => {
                const wsName =
                  typeof op.workspaceId === "object" && op.workspaceId !== null
                    ? op.workspaceId.name
                    : "Workspace";
                return (
                  <tr key={op.id} className="hover:bg-slate-900/40">
                    <td className="px-4 py-3 font-medium text-white">
                      {wsName}
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-300">
                      {op.opType}
                    </td>
                    <td className="px-4 py-3 font-mono text-blue-400">
                      {op.baseRevision} &rarr; {op.resultingRevision}
                    </td>
                    <td className="px-4 py-3 text-slate-400 max-w-[220px] truncate">
                      {op.changedKeys.join(", ") || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-medium",
                          op.status === "applied"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : op.status === "auto_merged"
                              ? "bg-blue-500/15 text-blue-300"
                              : "bg-red-500/15 text-red-300"
                        )}
                      >
                        {op.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {new Date(op.createdAt).toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function HistoryPage() {
  return (
    <AuthenticatedShell>
      <HistoryContent />
    </AuthenticatedShell>
  );
}
