"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { Button } from "@/components/ui/Button";
import {
  EmptyPanel,
  PageHeader,
  StatCard,
  StatusDot,
  SurfaceCard,
} from "@/components/ui/ConsolePrimitives";
import { CardGridSkeleton, Skeleton } from "@/components/ui/Skeleton";
import { authService } from "@/services/authService";
import { syncClientService } from "@/services/syncClientService";
import { workspaceService } from "@/services/workspaceService";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { HealthResponse } from "@/types/auth";
import type {
  ConflictRecordItem,
  DeviceRecord,
  StateHistoryItem,
  WorkspaceSummary,
} from "@/types/workspace";

function OverviewContent() {
  const pendingQueueCount = useWorkspaceStore((s) => s.pendingQueueCount);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [devices, setDevices] = useState<DeviceRecord[]>([]);
  const [openConflicts, setOpenConflicts] = useState<ConflictRecordItem[]>([]);
  const [snapshots, setSnapshots] = useState<StateHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOverview = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [healthRes, wsRes, devRes, confRes, histRes] =
        await Promise.allSettled([
          authService.getHealth(),
          workspaceService.listWorkspaces(),
          workspaceService.listDevices(),
          workspaceService.listConflicts("open"),
          workspaceService.listGlobalHistory(),
        ]);

      if (healthRes.status === "fulfilled") setHealth(healthRes.value);
      if (wsRes.status === "fulfilled") setWorkspaces(wsRes.value.workspaces);
      if (devRes.status === "fulfilled") setDevices(devRes.value.devices);
      if (confRes.status === "fulfilled")
        setOpenConflicts(confRes.value.conflicts);
      if (histRes.status === "fulfilled")
        setSnapshots(histRes.value.snapshots.slice(0, 5));
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      authService.getHealth(),
      workspaceService.listWorkspaces(),
      workspaceService.listDevices(),
      workspaceService.listConflicts("open"),
      workspaceService.listGlobalHistory(),
    ])
      .then(([healthRes, wsRes, devRes, confRes, histRes]) => {
        if (!active) return;
        if (healthRes.status === "fulfilled") setHealth(healthRes.value);
        if (wsRes.status === "fulfilled") setWorkspaces(wsRes.value.workspaces);
        if (devRes.status === "fulfilled") setDevices(devRes.value.devices);
        if (confRes.status === "fulfilled")
          setOpenConflicts(confRes.value.conflicts);
        if (histRes.status === "fulfilled")
          setSnapshots(histRes.value.snapshots.slice(0, 5));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsubscribe = syncClientService.onWorkspacesUpdated(() => {
      void loadOverview(true);
    });

    const handleResumeSync = () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        void loadOverview(true);
      }
    };

    window.addEventListener("focus", handleResumeSync);
    document.addEventListener("visibilitychange", handleResumeSync);
    const intervalId = window.setInterval(handleResumeSync, 5000);

    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener("focus", handleResumeSync);
      document.removeEventListener("visibilitychange", handleResumeSync);
      window.clearInterval(intervalId);
    };
  }, [loadOverview]);

  const latestWorkspace = workspaces[0] ?? null;
  const onlineDevicesCount = devices.filter((d) => d.status === "online").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workspace overview"
        description="Live summary of your workspaces, connected devices, offline queue, and recent snapshots"
        actions={
          <>
            <StatusDot
              tone={health?.database.connected ? "positive" : "warning"}
              label={
                health?.database.connected
                  ? "Atlas connected"
                  : "Checking backend"
              }
            />
            <Button
              type="button"
              variant="dark-secondary"
              size="sm"
              onClick={() => void loadOverview()}
            >
              <RefreshCw
                className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"}
                strokeWidth={1.5}
              />
              Refresh
            </Button>
          </>
        }
      />

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {loading ? (
          Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-white/[0.1] bg-[#080a0f]/80 backdrop-blur-xl p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex flex-col justify-between gap-3"
            >
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-32" />
            </div>
          ))
        ) : (
          <>
            <StatCard
              label="Workspaces"
              value={workspaces.length}
              meta="Stored in MongoDB Atlas"
            />
            <StatCard
              label="Connected devices"
              value={`${onlineDevicesCount} / ${devices.length}`}
              meta="Online vs registered"
            />
            <StatCard
              label="Offline queue"
              value={pendingQueueCount}
              meta="Pending IndexedDB operations"
            />
            <StatCard
              label="Open conflicts"
              value={openConflicts.length}
              meta={
                openConflicts.length > 0
                  ? "Requires manual review"
                  : "All revisions aligned"
              }
            />
          </>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <SurfaceCard className="space-y-4">
            <div className="flex flex-wrap items-start sm:items-center justify-between gap-3 sm:gap-4">
              <div className="min-w-0">
                <h2 className="text-base font-medium text-white">
                  Recent workspaces
                </h2>
                <p className="text-xs text-[#8e8e93]">
                  Open any workspace to restore its layout and draft inputs
                </p>
              </div>
              <Link
                href="/dashboard/workspaces"
                className="inline-flex h-8 items-center whitespace-nowrap shrink-0 rounded-full bg-white px-3 sm:px-3.5 text-[11px] sm:text-xs font-medium text-[#0a0a0a] hover:bg-[#ededed] transition-colors duration-150"
              >
                Manage workspaces
              </Link>
            </div>

            {loading ? (
              <CardGridSkeleton
                count={2}
                columns="grid-cols-1 sm:grid-cols-2"
              />
            ) : workspaces.length === 0 ? (
              <EmptyPanel
                title="No workspaces yet"
                description="Create a workspace to start building dashboards and capturing session state"
                action={
                  <Link
                    href="/dashboard/workspaces"
                    className="inline-flex h-9 items-center whitespace-nowrap shrink-0 rounded-full bg-white px-4 text-[11px] sm:text-xs font-medium text-[#0a0a0a] hover:bg-[#ededed]"
                  >
                    New workspace
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {workspaces.slice(0, 4).map((ws) => (
                  <Link
                    key={ws.id}
                    href={`/dashboard/workspaces/${ws.id}`}
                    className="rounded-2xl border border-[#2a2a2a] bg-[#0a0a0a] p-4 space-y-3 hover:border-[#3a3a3c] hover:bg-[#1f1f1f]/60 transition-colors duration-150"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-medium text-white truncate">
                        {ws.name}
                      </h3>
                      <span className="font-mono text-xs text-[#6e6e73] tabular-nums shrink-0">
                        rev {ws.revision ?? ws.currentRevision}
                      </span>
                    </div>
                    <p className="text-xs text-[#8e8e93] truncate">
                      {ws.description || `${ws.template} template`}
                    </p>
                    <div className="flex items-center justify-between text-xs text-[#6e6e73] tabular-nums">
                      <span>{ws.widgetCount} widgets</span>
                      <span className="capitalize">
                        {ws.workflowStage ?? "building"}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </SurfaceCard>

          <SurfaceCard className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-medium text-white">
                Last active session
              </h2>
              {latestWorkspace && (
                <Link
                  href={`/dashboard/workspaces/${latestWorkspace.id}`}
                  className="whitespace-nowrap text-xs font-medium text-[#3b82f6] hover:underline"
                >
                  Resume session
                </Link>
              )}
            </div>

            {loading ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#2a2a2a] bg-[#0a0a0a] p-3 space-y-2"
                  >
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                ))}
              </div>
            ) : !latestWorkspace ? (
              <p className="text-xs text-[#6e6e73] py-2">
                No active session recorded yet
              </p>
            ) : (
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-xl border border-[#2a2a2a] bg-[#0a0a0a] p-3">
                  <dt className="text-[#6e6e73]">Workspace</dt>
                  <dd className="mt-1 font-medium text-white truncate">
                    {latestWorkspace.name}
                  </dd>
                </div>
                <div className="rounded-xl border border-[#2a2a2a] bg-[#0a0a0a] p-3">
                  <dt className="text-[#6e6e73]">Revision</dt>
                  <dd className="mt-1 font-mono font-medium text-white tabular-nums">
                    rev {latestWorkspace.revision ?? latestWorkspace.currentRevision}
                  </dd>
                </div>
                <div className="rounded-xl border border-[#2a2a2a] bg-[#0a0a0a] p-3">
                  <dt className="text-[#6e6e73]">Stage</dt>
                  <dd className="mt-1 font-medium capitalize text-white">
                    {latestWorkspace.workflowStage ?? "building"}
                  </dd>
                </div>
                <div className="rounded-xl border border-[#2a2a2a] bg-[#0a0a0a] p-3">
                  <dt className="text-[#6e6e73]">Last device</dt>
                  <dd className="mt-1 font-medium text-white truncate">
                    {latestWorkspace.sessionMeta?.lastDeviceName ?? "Current"}
                  </dd>
                </div>
              </dl>
            )}
          </SurfaceCard>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <SurfaceCard className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-white">
                Connected devices
              </h2>
              <Link
                href="/dashboard/devices"
                className="text-xs text-[#8e8e93] hover:text-white"
              >
                View all
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5 flex-1">
                      <Skeleton className="h-3.5 w-32" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                    <Skeleton className="h-3.5 w-14 rounded-full" />
                  </div>
                ))}
              </div>
            ) : devices.length === 0 ? (
              <p className="text-xs text-[#6e6e73]">No devices registered yet</p>
            ) : (
              <ul className="divide-y divide-[#2a2a2a]">
                {devices.slice(0, 4).map((dev) => (
                  <li
                    key={dev.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-white truncate">
                        {dev.name}
                      </p>
                      <p className="text-[#6e6e73] tabular-nums">
                        {new Date(dev.lastSeenAt).toLocaleTimeString()}
                      </p>
                    </div>
                    <StatusDot
                      tone={dev.status === "online" ? "positive" : "neutral"}
                      label={dev.status}
                    />
                  </li>
                ))}
              </ul>
            )}
          </SurfaceCard>

          <SurfaceCard className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-white">
                Recent snapshots
              </h2>
              <Link
                href="/dashboard/history"
                className="text-xs text-[#8e8e93] hover:text-white"
              >
                Timeline
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="space-y-1.5 flex-1">
                      <Skeleton className="h-3.5 w-36" />
                      <Skeleton className="h-3 w-24" />
                    </div>
                    <Skeleton className="h-3.5 w-12 rounded-full" />
                  </div>
                ))}
              </div>
            ) : snapshots.length === 0 ? (
              <p className="text-xs text-[#6e6e73]">
                No snapshots recorded yet
              </p>
            ) : (
              <ul className="divide-y divide-[#2a2a2a]">
                {snapshots.map((snap) => (
                  <li
                    key={snap.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-white truncate">
                        {snap.label}
                      </p>
                      <p className="text-[#6e6e73] tabular-nums">
                        {new Date(snap.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className="font-mono text-[#6e6e73] tabular-nums shrink-0">
                      rev {snap.revision}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <AuthenticatedShell>
      <OverviewContent />
    </AuthenticatedShell>
  );
}
