"use client";

import React, { useEffect, useState } from "react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { Button } from "@/components/ui/Button";
import { PageHeader, SurfaceCard } from "@/components/ui/ConsolePrimitives";
import { HoldButton } from "@/components/ui/HoldButton";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { db } from "@/database/db";
import { useAuth } from "@/hooks/useAuth";
import { ApiClientError } from "@/lib/api";
import { authService } from "@/services/authService";
import { syncClientService } from "@/services/syncClientService";

function SettingsContent() {
  const { user, refreshSession } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwMsg, setPwMsg] = useState<string | null>(null);
  const [pwErr, setPwErr] = useState<string | null>(null);

  const [localStats, setLocalStats] = useState({ states: 0, queue: 0 });
  const [statsLoading, setStatsLoading] = useState(Boolean(db));

  useEffect(() => {
    if (!db) return;
    Promise.all([db.workspaceStates.count(), db.syncQueue.count()])
      .then(([states, queue]) => setLocalStats({ states, queue }))
      .finally(() => setStatsLoading(false));
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setProfileErr(null);
    try {
      await authService.updateProfile(name);
      await refreshSession();
      setProfileMsg("Profile updated");
    } catch (err) {
      setProfileErr(
        err instanceof ApiClientError ? err.message : "Failed to update profile"
      );
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    setPwErr(null);
    try {
      const res = await authService.changePassword(currentPassword, newPassword);
      setPwMsg(res.message);
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setPwErr(
        err instanceof ApiClientError ? err.message : "Failed to update password"
      );
    }
  };

  const handleClearLocalCache = async () => {
    if (!db) return;
    await Promise.all([db.workspaceStates.clear(), db.syncQueue.clear()]);
    await syncClientService.refreshQueueCount(user?.id);
    setLocalStats({ states: 0, queue: 0 });
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader
        title="Settings"
        description="Manage your profile, password, and local IndexedDB storage"
      />

      <SurfaceCard>
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <h2 className="text-base font-medium text-white">Profile details</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full name"
              surface="dark"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <Input
              label="Email address"
              surface="dark"
              type="email"
              disabled
              value={user?.email ?? ""}
              className="opacity-60"
            />
          </div>

          {profileMsg && (
            <p className="text-xs text-[#4cc38a]">{profileMsg}</p>
          )}
          {profileErr && <p className="text-xs text-[#e5484d]">{profileErr}</p>}

          <Button type="submit" variant="dark-primary" size="sm">
            Save profile
          </Button>
        </form>
      </SurfaceCard>

      <SurfaceCard>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <h2 className="text-base font-medium text-white">Change password</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Current password"
              surface="dark"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
            <Input
              label="New password"
              surface="dark"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>

          {pwMsg && <p className="text-xs text-[#4cc38a]">{pwMsg}</p>}
          {pwErr && <p className="text-xs text-[#e5484d]">{pwErr}</p>}

          <Button type="submit" variant="dark-secondary" size="sm">
            Update password
          </Button>
        </form>
      </SurfaceCard>

      <SurfaceCard className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-base font-medium text-white">
            Local IndexedDB cache
          </h2>
          <p className="text-xs text-[#8e8e93] tabular-nums">
            {statsLoading ? (
              <Skeleton className="inline-block h-3.5 w-44 align-middle" />
            ) : (
              <>
                Cached states: {localStats.states} &middot; Queued operations:{" "}
                {localStats.queue}
              </>
            )}
          </p>
        </div>

        <HoldButton
          surface="dark"
          variant="danger"
          label="Hold to clear cache"
          holdingLabel="Clearing..."
          onConfirm={() => void handleClearLocalCache()}
        />
      </SurfaceCard>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <AuthenticatedShell>
      <SettingsContent />
    </AuthenticatedShell>
  );
}
