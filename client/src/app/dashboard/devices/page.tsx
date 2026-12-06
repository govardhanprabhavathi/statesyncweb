"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Laptop, RefreshCw, Trash2 } from "lucide-react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { Button } from "@/components/ui/Button";
import {
  EmptyPanel,
  PageHeader,
  StatusDot,
} from "@/components/ui/ConsolePrimitives";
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
      <PageHeader
        title="Connected devices"
        description="Authenticated browsers and active sessions linked to your account"
        actions={
          <Button
            type="button"
            variant="dark-secondary"
            size="sm"
            onClick={() => void loadDevices()}
          >
            <RefreshCw
              className={loading ? "h-3.5 w-3.5 animate-spin" : "h-3.5 w-3.5"}
              strokeWidth={1.5}
            />
            Refresh
          </Button>
        }
      />

      {loading && liveDevices.length === 0 ? (
        <div className="h-44 rounded-xl border border-white/[0.08] bg-[#19191b]" />
      ) : liveDevices.length === 0 ? (
        <EmptyPanel
          title="No devices registered"
          description="Devices register automatically when you sign in and connect to Socket.IO"
        />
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
                  "rounded-xl border bg-[#19191b] p-5 flex items-start justify-between gap-4",
                  isCurrent ? "border-[#3b82f6]/50" : "border-white/[0.08]"
                )}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-[#232325] text-[#a1a1a6]">
                    <Laptop className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-medium text-[#ededed]">
                        {device.name}
                      </h2>
                      {isCurrent && (
                        <span className="font-mono text-xs text-[#3b82f6]">
                          Current
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-xs text-[#85858b] truncate">
                      {device.deviceKey}
                    </p>
                    <p className="text-xs text-[#a1a1a6] tabular-nums">
                      {device.platform} &middot;{" "}
                      {new Date(device.lastSeenAt).toLocaleString()}
                    </p>
                    {activeWsName && (
                      <p className="text-xs text-[#a1a1a6]">
                        Active workspace: {activeWsName}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2 shrink-0">
                  <StatusDot
                    tone={device.status === "online" ? "positive" : "neutral"}
                    label={device.status}
                  />

                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(device.id)}
                      aria-label={`Remove ${device.name}`}
                      className="rounded-lg p-1.5 text-[#85858b] hover:bg-[#e5484d]/10 hover:text-[#e5484d] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={1.5} />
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
