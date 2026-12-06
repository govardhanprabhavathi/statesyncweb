"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Clock,
  FolderPlus,
  HardDrive,
  Laptop,
  Layers,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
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
  const { user } = useAuth();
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
        setSnapshots(histRes.value.snapshots.slice(0, 6));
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
          setSnapshots(histRes.value.snapshots.slice(0, 6));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const firstName = user?.name.trim().split(/\s+/)[0] || "User";
  const latestWorkspace = workspaces[0] ?? null;
  const onlineDevicesCount = devices.filter((d) => d.status === "online").length;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <section className="rounded-2xl border border-slate-800/90 bg-gradient-to-r from-[#0d1526] via-[#0b1220] to-[#0b111d] p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-400">
              <ShieldCheck className="h-3.5 w-3.5" />
              StateSync Studio Operational
            </div>
            <h1 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Welcome back, {firstName}
            </h1>
            <p className="mt-1.5 text-sm text-slate-400 max-w-2xl">
              Manage interactive workspaces, monitor live cross-device sessions,
              and recover interrupted states from MongoDB Atlas and IndexedDB.
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-[#080c14]/90 p-4 min-w-[230px]">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Backend &amp; Atlas</span>
              <button
                type="button"
                onClick={() => void loadOverview()}
                className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                <RefreshCw
                  className={cn("h-3 w-3", loading && "animate-spin")}
                />
                Refresh
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span
                className={cn(
                  "h-2.5 w-2.5 rounded-full",
                  health?.database.connected ? "bg-emerald-400" : "bg-amber-400"
                )}
              />
              <span className="text-sm font-semibold text-white">
                {health?.database.connected
                  ? "MongoDB Atlas Connected"
                  : "Checking Connection..."}
              </span>
            </div>
            <p className="mt-1 text-[11px] font-mono text-slate-500">
              Socket.IO Real-Time Ready
            </p>
          </div>
        </div>
      </section>

      {/* Metrics Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Workspaces</span>
            <Layers className="h-4 w-4 text-blue-400" />
          </div>
          <p className="mt-3 text-2xl font-bold text-white">{workspaces.length}</p>
          <p className="mt-1 text-xs text-slate-500">Saved in MongoDB Atlas</p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Connected Devices</span>
            <Laptop className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-3 text-2xl font-bold text-white">
            {onlineDevicesCount} / {devices.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Online / registered</p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Offline Queue</span>
            <HardDrive className="h-4 w-4 text-blue-400" />
          </div>
          <p className="mt-3 text-2xl font-bold text-white">
            {pendingQueueCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">Pending IndexedDB ops</p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Open Conflicts</span>
            <AlertTriangle
              className={cn(
                "h-4 w-4",
                openConflicts.length > 0 ? "text-red-400" : "text-slate-500"
              )}
            />
          </div>
          <p className="mt-3 text-2xl font-bold text-white">
            {openConflicts.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {openConflicts.length > 0 ? "Action required" : "All states aligned"}
          </p>
        </div>
      </section>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {/* Recent Workspaces */}
          <div className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Recent Workspaces
                </h2>
                <p className="text-xs text-slate-400">
                  Resume editing with full layout &amp; UI context preserved
                </p>
              </div>
              <Link
                href="/dashboard/workspaces"
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-500"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                Manage Workspaces
              </Link>
            </div>

            {workspaces.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-800 bg-[#080c14]/70 p-8 text-center">
                <p className="text-sm font-medium text-slate-300">
                  No workspaces created yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Create your first workspace to unlock the interactive widget
                  builder and live state capture.
                </p>
                <Link
                  href="/dashboard/workspaces"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-500"
                >
                  Create Workspace
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {workspaces.slice(0, 4).map((ws) => (
                  <Link
                    key={ws.id}
                    href={`/dashboard/workspaces/${ws.id}`}
                    className="rounded-xl border border-slate-800 bg-[#080c14] p-4 transition-colors hover:border-blue-500/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-white truncate">
                        {ws.name}
                      </h3>
                      <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-blue-400 shrink-0">
                        rev {ws.revision ?? ws.currentRevision}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400 truncate">
                      {ws.description || `${ws.template} template`}
                    </p>
                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-500">
                      <span>{ws.widgetCount} widgets</span>
                      <span className="capitalize text-slate-300">
                        {ws.workflowStage ?? "building"}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Last Active Session */}
          <div className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 text-blue-400" />
                <h2 className="text-base font-semibold text-white">
                  Last Active Session
                </h2>
              </div>
              {latestWorkspace && (
                <Link
                  href={`/dashboard/workspaces/${latestWorkspace.id}`}
                  className="text-xs font-medium text-blue-400 hover:text-blue-300 inline-flex items-center gap-1"
                >
                  Resume Session
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>

            {!latestWorkspace ? (
              <p className="text-xs text-slate-500 py-4">
                No active session recorded yet.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3">
                  <span className="text-slate-500">Workspace</span>
                  <p className="mt-1 font-semibold text-white truncate">
                    {latestWorkspace.name}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3">
                  <span className="text-slate-500">Revision</span>
                  <p className="mt-1 font-mono font-semibold text-blue-400">
                    rev {latestWorkspace.revision ?? latestWorkspace.currentRevision}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3">
                  <span className="text-slate-500">Workflow Stage</span>
                  <p className="mt-1 font-semibold capitalize text-white">
                    {latestWorkspace.workflowStage ?? "building"}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-800 bg-[#080c14] p-3">
                  <span className="text-slate-500">Last Device</span>
                  <p className="mt-1 font-semibold text-white truncate">
                    {latestWorkspace.sessionMeta?.lastDeviceName ?? "Current"}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">
                Connected Devices
              </h2>
              <Link
                href="/dashboard/devices"
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                View all
              </Link>
            </div>

            {devices.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                Registering current browser session...
              </p>
            ) : (
              <ul className="space-y-2">
                {devices.slice(0, 4).map((dev) => (
                  <li
                    key={dev.id}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#080c14] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-200 truncate">
                        {dev.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {new Date(dev.lastSeenAt).toLocaleTimeString()}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-medium",
                        dev.status === "online"
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-slate-800 text-slate-400"
                      )}
                    >
                      {dev.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <Activity className="h-4 w-4 text-blue-400" />
                Recent Snapshots
              </h2>
              <Link
                href="/dashboard/history"
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                Timeline
              </Link>
            </div>

            {snapshots.length === 0 ? (
              <p className="text-xs text-slate-500 py-3">
                No snapshots recorded yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {snapshots.map((snap) => (
                  <li
                    key={snap.id}
                    className="rounded-lg border border-slate-800 bg-[#080c14] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-200 truncate">
                        {snap.label}
                      </span>
                      <span className="font-mono text-[10px] text-blue-400 shrink-0">
                        rev {snap.revision}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {new Date(snap.createdAt).toLocaleString()}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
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
