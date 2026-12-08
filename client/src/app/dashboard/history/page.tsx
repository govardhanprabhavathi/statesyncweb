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
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { ListRowsSkeleton } from "@/components/ui/Skeleton";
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
            className="h-9 rounded-full border border-[#2a2a2a] bg-[#161616] px-4 text-xs text-white focus:border-[#3b9eff] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e8eff]"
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

      <SegmentedControl
        surface="dark"
        size="md"
        value={tab}
        onChange={setTab}
        options={[
          { value: "snapshots", label: "Snapshots", count: snapshots.length },
          { value: "operations", label: "Sync operations", count: operations.length },
        ]}
      />

      {loading ? (
        <ListRowsSkeleton rows={5} />
      ) : tab === "snapshots" ? (
        snapshots.length === 0 ? (
          <EmptyPanel
            title="No state snapshots"
            description="Create a snapshot in any workspace editor to record a checkpoint"
          />
        ) : (
          <SurfaceCard className="divide-y divide-[#2a2a2a] p-0 sm:p-0 overflow-hidden">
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
                      <span className="text-xs text-[#8e8e93]">{wsName}</span>
                      <span className="font-medium text-white">
                        {snap.label}
                      </span>
                      <span className="font-mono text-xs text-[#6e6e73] tabular-nums">
                        rev {snap.revision}
                      </span>
                      <span className="rounded-full border border-[#2a2a2a] bg-[#0a0a0a] px-2 py-0.5 font-mono text-[10px] uppercase text-[#8e8e93]">
                        {snap.snapshotType}
                      </span>
                    </div>
                    <p className="text-xs text-[#6e6e73] tabular-nums">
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
        <div className="rounded-2xl border border-[#2a2a2a] bg-[#161616] overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#2a2a2a] bg-[#0a0a0a] text-[#6e6e73]">
              <tr>
                <th className="px-4 py-3 font-medium">Workspace</th>
                <th className="px-4 py-3 font-medium">Operation</th>
                <th className="px-4 py-3 font-medium">Revisions</th>
                <th className="px-4 py-3 font-medium">Changed keys</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2a2a2a]">
              {operations.map((op) => {
                const wsName =
                  typeof op.workspaceId === "object" && op.workspaceId !== null
                    ? op.workspaceId.name
                    : "Workspace";
                return (
                  <tr
                    key={op.id}
                    className="hover:bg-[#1f1f1f]/60 transition-colors duration-150"
                  >
                    <td className="px-4 py-3 font-medium text-white">
                      {wsName}
                    </td>
                    <td className="px-4 py-3 font-mono text-[#a8a8a8]">
                      {op.opType}
                    </td>
                    <td className="px-4 py-3 font-mono text-white tabular-nums">
                      {op.baseRevision} &rarr; {op.resultingRevision}
                    </td>
                    <td className="px-4 py-3 text-[#6e6e73] max-w-56 truncate">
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
                    <td className="px-4 py-3 text-right text-[#6e6e73] tabular-nums">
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
