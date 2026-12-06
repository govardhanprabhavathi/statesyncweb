"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RefreshCw, RotateCcw } from "lucide-react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { Button } from "@/components/ui/Button";
import {
  EmptyPanel,
  PageHeader,
  StatusDot,
  SurfaceCard,
} from "@/components/ui/ConsolePrimitives";
import { db } from "@/database/db";
import { workspaceService } from "@/services/workspaceService";
import type { RecoverableSession, StateHistoryItem } from "@/types/workspace";

function RecoveryContent() {
  const router = useRouter();
  const [sessions, setSessions] = useState<RecoverableSession[]>([]);
  const [snapshots, setSnapshots] = useState<StateHistoryItem[]>([]);
  const [localDirtyCount, setLocalDirtyCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const loadRecoveryData = useCallback(async () => {
    setLoading(true);
    try {
      const [sessRes, histRes] = await Promise.all([
        workspaceService.getRecoverableSessions(),
        workspaceService.listGlobalHistory(),
      ]);
      setSessions(sessRes.sessions);
      setSnapshots(histRes.snapshots.slice(0, 15));

      if (db) {
        const localRows = await db.workspaceStates.toArray();
        setLocalDirtyCount(localRows.filter((r) => r.dirty).length);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [sessRes, histRes] = await Promise.all([
          workspaceService.getRecoverableSessions(),
          workspaceService.listGlobalHistory(),
        ]);
        if (!active) return;
        setSessions(sessRes.sessions);
        setSnapshots(histRes.snapshots.slice(0, 15));

        if (db) {
          const localRows = await db.workspaceStates.toArray();
          if (active) setLocalDirtyCount(localRows.filter((r) => r.dirty).length);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleRestoreSnapshot = async (snap: StateHistoryItem) => {
    const wsId =
      typeof snap.workspaceId === "string"
        ? snap.workspaceId
        : snap.workspaceId?._id;
    if (!wsId) return;

    setRestoringId(snap.id);
    try {
      await workspaceService.restoreSnapshot(wsId, snap.id);
      router.push(`/dashboard/workspaces/${wsId}`);
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recovery center"
        description="Inspect interrupted sessions, unsaved local IndexedDB checkpoints, and restore earlier workspace stages"
        actions={
          <Button
            type="button"
            variant="dark-secondary"
            size="sm"
            onClick={() => void loadRecoveryData()}
          >
            <RefreshCw
              className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"}
              strokeWidth={1.5}
            />
            Scan sessions
          </Button>
        }
      />

      {localDirtyCount > 0 && (
        <div className="rounded-xl border border-[#e5a93c]/30 bg-[#e5a93c]/10 px-4 py-3 text-xs text-[#ededed] flex items-center justify-between gap-4">
          <span>
            {localDirtyCount} workspace(s) have unsynchronized changes stored in
            local IndexedDB
          </span>
          <StatusDot tone="warning" label="Pending sync" />
        </div>
      )}

      <SurfaceCard className="space-y-4">
        <h2 className="text-base font-medium text-[#ededed]">
          Recoverable sessions
        </h2>

        {loading ? (
          <div className="h-32 rounded-lg bg-[#141415]" />
        ) : sessions.length === 0 ? (
          <EmptyPanel
            title="No workspace sessions found"
            description="Open or create a workspace to capture recoverable state checkpoints"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sessions.map((session) => (
              <div
                key={session.workspaceId}
                className="rounded-xl border border-white/[0.08] bg-[#141415] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="text-sm font-medium text-[#ededed]">
                      {session.workspaceName}
                    </h3>
                    <p className="text-xs text-[#a1a1a6] tabular-nums">
                      Stage: <span className="capitalize">{session.workflowStage}</span>{" "}
                      &middot; Tab: {session.activeTab} &middot; Scroll:{" "}
                      {session.scrollY}px
                    </p>
                  </div>
                  <StatusDot
                    tone={session.sessionMeta?.interrupted ? "warning" : "positive"}
                    label={
                      session.sessionMeta?.interrupted
                        ? "Interrupted"
                        : "Recoverable"
                    }
                  />
                </div>

                <div className="flex flex-wrap gap-3 text-xs text-[#85858b] tabular-nums">
                  <span className="font-mono text-[#a1a1a6]">
                    rev {session.revision}
                  </span>
                  <span>{session.widgetCount} widgets</span>
                  <span>{session.snapshotCount} snapshots</span>
                  {session.unsavedInputCount > 0 && (
                    <span className="text-[#3b82f6]">
                      {session.unsavedInputCount} draft input(s)
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/[0.08]">
                  <span className="text-xs text-[#85858b] tabular-nums">
                    {new Date(session.lastOpenedAt).toLocaleString()}
                  </span>
                  <Link
                    href={`/dashboard/workspaces/${session.workspaceId}`}
                    className="inline-flex h-8 items-center rounded-lg bg-[#ededed] px-3 text-xs font-medium text-[#141415] hover:bg-white transition-colors duration-150"
                  >
                    Reconstruct
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>

      <SurfaceCard className="space-y-4">
        <h2 className="text-base font-medium text-[#ededed]">
          Recent state snapshots
        </h2>

        {snapshots.length === 0 ? (
          <p className="text-xs text-[#85858b]">No snapshots created yet</p>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {snapshots.map((snap) => {
              const wsName =
                typeof snap.workspaceId === "object" && snap.workspaceId !== null
                  ? snap.workspaceId.name
                  : "Workspace";
              return (
                <div
                  key={snap.id}
                  className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap text-sm">
                      <span className="text-xs font-medium text-[#a1a1a6]">
                        {wsName}
                      </span>
                      <span className="font-medium text-[#ededed]">
                        {snap.label}
                      </span>
                      <span className="font-mono text-xs text-[#85858b] tabular-nums">
                        rev {snap.revision}
                      </span>
                    </div>
                    <p className="text-xs text-[#85858b] tabular-nums">
                      {new Date(snap.createdAt).toLocaleString()} &middot;{" "}
                      {snap.statePayload?.widgets?.length ?? 0} widgets &middot;{" "}
                      {snap.statePayload?.uiState?.workflowStage ?? "building"}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="dark-secondary"
                    size="sm"
                    disabled={restoringId === snap.id}
                    onClick={() => void handleRestoreSnapshot(snap)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                    {restoringId === snap.id ? "Restoring" : "Restore"}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}

export default function RecoveryPage() {
  return (
    <AuthenticatedShell>
      <RecoveryContent />
    </AuthenticatedShell>
  );
}
