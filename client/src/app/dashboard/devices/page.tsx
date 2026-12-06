"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Laptop, RefreshCw, Trash2, Wifi, WifiOff } from "lucide-react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { getOrCreateLocalDevice } from "@/database/db";
import { cn } from "@/lib/utils";
import { workspaceService } from "@/services/workspaceService";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { DeviceRecord } from "@/types/workspace";

function DevicesContent() {
  const liveDevices = useWorkspaceStore((s) => s.devices);
  const setLiveDevices = useWorkspaceStore((s) => s.setDevices);
  const [currentDeviceKey, setCurrentDeviceKey] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const loadDevices = useCallback(async () => {
    setLoading(true);
    try {
      const localDev = await getOrCreateLocalDevice();
      setCurrentDeviceKey(localDev.deviceKey);
      await workspaceService.registerDevice({
        deviceKey: localDev.deviceKey,
        name: localDev.name,
        platform: localDev.platform,
      });
      const res = await workspaceService.listDevices();
      setLiveDevices(res.devices);
    } finally {
      setLoading(false);
    }
  }, [setLiveDevices]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const localDev = await getOrCreateLocalDevice();
        if (!active) return;
        setCurrentDeviceKey(localDev.deviceKey);
        await workspaceService.registerDevice({
          deviceKey: localDev.deviceKey,
          name: localDev.name,
          platform: localDev.platform,
        });
        const res = await workspaceService.listDevices();
        if (active) setLiveDevices(res.devices);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [setLiveDevices]);

  const handleDelete = async (id: string) => {
    await workspaceService.deleteDevice(id);
    setLiveDevices(liveDevices.filter((d) => d.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Connected Devices
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Authenticated browsers and devices registered to your StateSync
            Studio account via Socket.IO.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDevices()}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800 cursor-pointer"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          Refresh
        </button>
      </div>

      {loading && liveDevices.length === 0 ? (
        <div className="h-48 rounded-xl border border-slate-800 bg-[#0b111d] animate-pulse" />
      ) : liveDevices.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#0b111d] p-10 text-center text-sm text-slate-400">
          No devices registered yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {liveDevices.map((device: DeviceRecord) => {
            const isCurrent = device.deviceKey === currentDeviceKey;
            const activeWsName =
              typeof device.activeWorkspaceId === "object" &&
              device.activeWorkspaceId !== null
                ? device.activeWorkspaceId.name
                : null;

            return (
              <div
                key={device.id}
                className={cn(
                  "rounded-xl border bg-[#0b111d] p-5 flex items-start justify-between gap-4",
                  isCurrent ? "border-blue-500/40" : "border-slate-800/80"
                )}
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-blue-400">
                    <Laptop className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-semibold text-white">
                        {device.name}
                      </h2>
                      {isCurrent && (
                        <span className="rounded bg-blue-600/20 border border-blue-500/30 px-2 py-0.5 text-[10px] font-medium text-blue-300">
                          This Device
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-slate-500 truncate">
                      {device.deviceKey}
                    </p>
                    <p className="mt-2 text-xs text-slate-400">
                      Platform: {device.platform} &middot; Last seen:{" "}
                      {new Date(device.lastSeenAt).toLocaleString()}
                    </p>
                    {activeWsName && (
                      <p className="mt-1 text-xs text-blue-400">
                        Active workspace: {activeWsName}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                      device.status === "online"
                        ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                        : "bg-slate-800 text-slate-400"
                    )}
                  >
                    {device.status === "online" ? (
                      <Wifi className="h-3 w-3" />
                    ) : (
                      <WifiOff className="h-3 w-3" />
                    )}
                    {device.status}
                  </span>

                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(device.id)}
                      aria-label={`Remove ${device.name}`}
                      className="rounded-md p-1.5 text-slate-500 hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function DevicesPage() {
  return (
    <AuthenticatedShell>
      <DevicesContent />
    </AuthenticatedShell>
  );
}
