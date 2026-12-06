"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw } from "lucide-react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { Button } from "@/components/ui/Button";
import {
  EmptyPanel,
  PageHeader,
  SurfaceCard,
} from "@/components/ui/ConsolePrimitives";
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
      <PageHeader
        title="Version history"
        description="Auditable log of saved checkpoints, revision increments, and sync operations"
        actions={
          <select
            value={selectedWs}
            onChange={(e) => handleWorkspaceFilterChange(e.target.value)}
            aria-label="Filter by workspace"
            className="h-9 rounded-lg border border-white/[0.08] bg-[#19191b] px-3 text-xs text-[#ededed] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6]"
          >
            <option value="">All workspaces</option>
            {workspaces.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        }
      />

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab("snapshots")}
          className={cn(
            "h-9 rounded-lg px-3.5 text-xs font-medium transition-colors duration-150 cursor-pointer tabular-nums",
            tab === "snapshots"
              ? "bg-[#232325] text-[#ededed] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
              : "border border-white/[0.08] bg-[#19191b] text-[#a1a1a6] hover:text-[#ededed]"
          )}
        >
          Snapshots ({snapshots.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("operations")}
          className={cn(
            "h-9 rounded-lg px-3.5 text-xs font-medium transition-colors duration-150 cursor-pointer tabular-nums",
            tab === "operations"
              ? "bg-[#232325] text-[#ededed] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
              : "border border-white/[0.08] bg-[#19191b] text-[#a1a1a6] hover:text-[#ededed]"
          )}
        >
          Sync operations ({operations.length})
        </button>
      </div>

      {loading ? (
        <div className="h-48 rounded-xl border border-white/[0.08] bg-[#19191b]" />
      ) : tab === "snapshots" ? (
        snapshots.length === 0 ? (
          <EmptyPanel
            title="No state snapshots"
            description="Create a snapshot in any workspace editor to record a checkpoint"
          />
        ) : (
          <SurfaceCard className="divide-y divide-white/[0.06] p-0 sm:p-0">
            {snapshots.map((snap) => {
              const wsName =
                typeof snap.workspaceId === "object" && snap.workspaceId !== null
                  ? snap.workspaceId.name
                  : "Workspace";
              return (
                <div
                  key={snap.id}
                  className="px-5 py-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2.5 flex-wrap text-sm">
                      <span className="text-xs text-[#a1a1a6]">{wsName}</span>
                      <span className="font-medium text-[#ededed]">
                        {snap.label}
                      </span>
                      <span className="font-mono text-xs text-[#85858b] tabular-nums">
                        rev {snap.revision}
                      </span>
                      <span className="rounded bg-[#232325] px-2 py-0.5 text-[11px] text-[#a1a1a6]">
                        {snap.snapshotType}
                      </span>
                    </div>
                    <p className="text-xs text-[#85858b] tabular-nums">
                      {new Date(snap.createdAt).toLocaleString()} &middot;{" "}
                      {snap.deviceName || "Server"} &middot;{" "}
                      {snap.statePayload?.widgets?.length ?? 0} widgets
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="dark-secondary"
                    size="sm"
                    onClick={() => void handleRestore(snap)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Restore
                  </Button>
                </div>
              );
            })}
          </SurfaceCard>
        )
      ) : operations.length === 0 ? (
        <EmptyPanel
          title="No sync operations"
          description="Synchronized edits and replays appear here"
        />
      ) : (
        <div className="rounded-xl border border-white/[0.08] bg-[#19191b] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.08] bg-[#141415] text-[#85858b]">
              <tr>
                <th className="px-4 py-3 font-medium">Workspace</th>
                <th className="px-4 py-3 font-medium">Operation</th>
                <th className="px-4 py-3 font-medium">Revisions</th>
                <th className="px-4 py-3 font-medium">Changed keys</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {operations.map((op) => {
                const wsName =
                  typeof op.workspaceId === "object" && op.workspaceId !== null
                    ? op.workspaceId.name
                    : "Workspace";
                return (
                  <tr
                    key={op.id}
                    className="hover:bg-[#232325]/60 transition-colors duration-150"
                  >
                    <td className="px-4 py-3 font-medium text-[#ededed]">
                      {wsName}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#a1a1a6]">
                      {op.opType}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#ededed] tabular-nums">
                      {op.baseRevision} &rarr; {op.resultingRevision}
                    </td>
                    <td className="px-4 py-3 text-[#85858b] max-w-56 truncate">
                      {op.changedKeys.join(", ") || "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "text-xs font-medium",
                          op.status === "applied"
                            ? "text-[#4cc38a]"
                            : op.status === "auto_merged"
                              ? "text-[#3b82f6]"
                              : "text-[#e5484d]"
                        )}
                      >
                        {op.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-[#85858b] tabular-nums">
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
