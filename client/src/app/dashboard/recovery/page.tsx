"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Clock,
  HardDriveDownload,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { db } from "@/database/db";
import { cn } from "@/lib/utils";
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
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Recovery Center
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Detect interrupted sessions, inspect local IndexedDB state, and
            restore previous workspace stages.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadRecoveryData()}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          Scan Sessions
        </button>
      </div>

      {localDirtyCount > 0 && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-center gap-3 text-xs text-amber-200">
          <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" />
          <span>
            Detected {localDirtyCount} workspace(s) with unsynchronized local
            changes in IndexedDB. Open a workspace below to resume or replay.
          </span>
        </div>
      )}

      {/* Recoverable Sessions */}
      <section className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <HardDriveDownload className="h-4 w-4 text-blue-400" />
          <h2 className="text-base font-semibold text-white">
            Recoverable Workspace Sessions
          </h2>
        </div>

        {loading ? (
          <div className="h-32 rounded-lg bg-slate-900 animate-pulse" />
        ) : sessions.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            No workspace sessions found.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sessions.map((session) => (
              <div
                key={session.workspaceId}
                className="rounded-xl border border-slate-800 bg-[#080c14] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      {session.workspaceName}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Stage:{" "}
                      <span className="capitalize text-slate-200">
                        {session.workflowStage}
                      </span>{" "}
                      &middot; Tab: {session.activeTab} &middot; Scroll:{" "}
                      {session.scrollY}px
                    </p>
                  </div>
                  {session.sessionMeta?.interrupted ? (
                    <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-medium text-amber-300">
                      Interrupted
                    </span>
                  ) : (
                    <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-medium text-emerald-300">
                      Recoverable
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 text-[11px] text-slate-400">
                  <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-blue-400">
                    rev {session.revision}
                  </span>
                  <span className="rounded bg-slate-900 px-2 py-0.5">
                    {session.widgetCount} widgets
                  </span>
                  <span className="rounded bg-slate-900 px-2 py-0.5">
                    {session.snapshotCount} snapshots
                  </span>
                  {session.unsavedInputCount > 0 && (
                    <span className="rounded bg-blue-500/15 px-2 py-0.5 text-blue-300">
                      {session.unsavedInputCount} draft input(s)
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                  <span className="text-[11px] text-slate-500 inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {new Date(session.lastOpenedAt).toLocaleString()}
                  </span>
                  <Link
                    href={`/dashboard/workspaces/${session.workspaceId}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500"
                  >
                    Reconstruct Session
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Recent Snapshots */}
      <section className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-5 space-y-4">
        <h2 className="text-base font-semibold text-white">
          Restore from Recent State Snapshots
        </h2>

        {snapshots.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            No snapshots created yet.
          </p>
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
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-800 bg-[#080c14] p-3.5"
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
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {new Date(snap.createdAt).toLocaleString()} &middot;{" "}
                      {snap.statePayload?.widgets?.length ?? 0} widgets &middot;
                      Stage: {snap.statePayload?.uiState?.workflowStage ?? "building"}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={restoringId === snap.id}
                    onClick={() => void handleRestoreSnapshot(snap)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500/50 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    {restoringId === snap.id ? "Restoring..." : "Restore & Open"}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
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
