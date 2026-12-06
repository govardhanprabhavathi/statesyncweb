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
import { authService } from "@/services/authService";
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

  const loadOverview = useCallback(async () => {
    setLoading(true);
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
      setLoading(false);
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

    return () => {
      active = false;
    };
  }, []);

  const latestWorkspace = workspaces[0] ?? null;
  const onlineDevicesCount = devices.filter((d) => d.status === "online").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Workspace overview"
        description="Live summary of your saved workspaces, connected devices, offline queue, and recent snapshots"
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

      {/* Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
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
      </section>

      {/* Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <SurfaceCard className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-medium text-[#ededed]">
                  Recent workspaces
                </h2>
                <p className="text-xs text-[#85858b]">
                  Open any workspace to restore its layout and draft inputs
                </p>
              </div>
              <Link
                href="/dashboard/workspaces"
                className="inline-flex h-8 items-center rounded-lg bg-[#ededed] px-3 text-xs font-medium text-[#141415] hover:bg-white transition-colors duration-150"
              >
                Manage workspaces
              </Link>
            </div>

            {workspaces.length === 0 ? (
              <EmptyPanel
                title="No workspaces yet"
                description="Create a workspace to start building dashboards and capturing session state"
                action={
                  <Link
                    href="/dashboard/workspaces"
                    className="inline-flex h-9 items-center rounded-lg bg-[#ededed] px-4 text-xs font-medium text-[#141415] hover:bg-white"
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
                    className="rounded-xl border border-white/[0.08] bg-[#141415] p-4 space-y-3 hover:bg-[#232325] transition-colors duration-150"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-medium text-[#ededed] truncate">
                        {ws.name}
                      </h3>
                      <span className="font-mono text-xs text-[#85858b] tabular-nums shrink-0">
                        rev {ws.revision ?? ws.currentRevision}
                      </span>
                    </div>
                    <p className="text-xs text-[#a1a1a6] truncate">
                      {ws.description || `${ws.template} template`}
                    </p>
                    <div className="flex items-center justify-between text-xs text-[#85858b] tabular-nums">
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
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-base font-medium text-[#ededed]">
                Last active session
              </h2>
              {latestWorkspace && (
                <Link
                  href={`/dashboard/workspaces/${latestWorkspace.id}`}
                  className="text-xs font-medium text-[#3b82f6] hover:underline"
                >
                  Resume session
                </Link>
              )}
            </div>

            {!latestWorkspace ? (
              <p className="text-xs text-[#85858b] py-2">
                No active session recorded yet
              </p>
            ) : (
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-lg border border-white/[0.08] bg-[#141415] p-3">
                  <dt className="text-[#85858b]">Workspace</dt>
                  <dd className="mt-1 font-medium text-[#ededed] truncate">
                    {latestWorkspace.name}
                  </dd>
                </div>
                <div className="rounded-lg border border-white/[0.08] bg-[#141415] p-3">
                  <dt className="text-[#85858b]">Revision</dt>
                  <dd className="mt-1 font-mono font-medium text-[#ededed] tabular-nums">
                    rev {latestWorkspace.revision ?? latestWorkspace.currentRevision}
                  </dd>
                </div>
                <div className="rounded-lg border border-white/[0.08] bg-[#141415] p-3">
                  <dt className="text-[#85858b]">Stage</dt>
                  <dd className="mt-1 font-medium capitalize text-[#ededed]">
                    {latestWorkspace.workflowStage ?? "building"}
                  </dd>
                </div>
                <div className="rounded-lg border border-white/[0.08] bg-[#141415] p-3">
                  <dt className="text-[#85858b]">Last device</dt>
                  <dd className="mt-1 font-medium text-[#ededed] truncate">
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
              <h2 className="text-sm font-medium text-[#ededed]">
                Connected devices
              </h2>
              <Link
                href="/dashboard/devices"
                className="text-xs text-[#a1a1a6] hover:text-[#ededed]"
              >
                View all
              </Link>
            </div>

            {devices.length === 0 ? (
              <p className="text-xs text-[#85858b]">
                No devices registered yet
              </p>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {devices.slice(0, 4).map((dev) => (
                  <li
                    key={dev.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#ededed] truncate">
                        {dev.name}
                      </p>
                      <p className="text-[#85858b] tabular-nums">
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
              <h2 className="text-sm font-medium text-[#ededed]">
                Recent snapshots
              </h2>
              <Link
                href="/dashboard/history"
                className="text-xs text-[#a1a1a6] hover:text-[#ededed]"
              >
                Timeline
              </Link>
            </div>

            {snapshots.length === 0 ? (
              <p className="text-xs text-[#85858b]">
                No snapshots recorded yet
              </p>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {snapshots.map((snap) => (
                  <li
                    key={snap.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-[#ededed] truncate">
                        {snap.label}
                      </p>
                      <p className="text-[#85858b] tabular-nums">
                        {new Date(snap.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className="font-mono text-[#85858b] tabular-nums shrink-0">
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
