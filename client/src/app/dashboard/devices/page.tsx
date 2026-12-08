"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Laptop, RefreshCw } from "lucide-react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { Button } from "@/components/ui/Button";
import {
  EmptyPanel,
  PageHeader,
  StatusDot,
} from "@/components/ui/ConsolePrimitives";
import { HoldButton } from "@/components/ui/HoldButton";
import { CardGridSkeleton } from "@/components/ui/Skeleton";
import { getOrCreateLocalDevice } from "@/database/db";
import { ApiClientError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { syncClientService } from "@/services/syncClientService";
import { workspaceService } from "@/services/workspaceService";
import { useWorkspaceStore } from "@/store/workspaceStore";
import type { DeviceRecord } from "@/types/workspace";

function DevicesContent() {
  const liveDevices = useWorkspaceStore((s) => s.devices);
  const setLiveDevices = useWorkspaceStore((s) => s.setDevices);
  const [currentDeviceKey, setCurrentDeviceKey] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDevices = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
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
      if (silent) setError(null);
    } catch (err) {
      if (!silent) {
        setError(
          err instanceof ApiClientError ? err.message : "Failed to load devices"
        );
      }
    } finally {
      if (!silent) setLoading(false);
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
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiClientError ? err.message : "Failed to load devices"
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    const handleResume = () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        void loadDevices(true);
      }
    };
    const unsubReconnect = syncClientService.onReconnect(() => {
      void loadDevices(true);
    });
    window.addEventListener("focus", handleResume);
    document.addEventListener("visibilitychange", handleResume);

    return () => {
      active = false;
      unsubReconnect();
      window.removeEventListener("focus", handleResume);
      document.removeEventListener("visibilitychange", handleResume);
    };
  }, [setLiveDevices, loadDevices]);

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

      {error && (
        <div className="rounded-2xl border border-[#e5484d]/30 bg-[#e5484d]/10 px-4 py-3 text-sm text-[#e5484d]">
          {error}
        </div>
      )}

      {loading && liveDevices.length === 0 ? (
        <CardGridSkeleton count={2} columns="grid-cols-1 md:grid-cols-2" />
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
                  "rounded-2xl border bg-[#161616] p-4 sm:p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4",
                  isCurrent ? "border-[#3a3a3c]" : "border-[#2a2a2a]"
                )}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#2a2a2a] bg-[#0a0a0a] text-[#a8a8a8]">
                    <Laptop className="h-4 w-4" strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-medium text-white">
                        {device.name}
                      </h2>
                      {isCurrent && (
                        <span className="rounded-full border border-[#2a2a2a] bg-[#1f1f1f] px-2 py-0.5 font-mono text-[10px] text-[#3b82f6]">
                          CURRENT
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-xs text-[#6e6e73] truncate">
                      {device.deviceKey}
                    </p>
                    <p className="text-xs text-[#8e8e93] tabular-nums">
                      {device.platform} &middot;{" "}
                      {new Date(device.lastSeenAt).toLocaleString()}
                    </p>
                    {activeWsName && (
                      <p className="text-xs text-[#a8a8a8]">
                        Active workspace: {activeWsName}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-row sm:flex-col items-center sm:items-end justify-between sm:justify-start gap-2.5 shrink-0 pt-1 sm:pt-0">
                  <StatusDot
                    tone={device.status === "online" ? "positive" : "neutral"}
                    label={device.status}
                  />

                  {!isCurrent && (
                    <HoldButton
                      surface="dark"
                      variant="danger"
                      label="Remove"
                      holdingLabel="Hold..."
                      onConfirm={() => void handleDelete(device.id)}
                      className="h-7 px-2.5"
                    />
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
