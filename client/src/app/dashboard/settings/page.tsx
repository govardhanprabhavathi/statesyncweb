"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Database, KeyRound, Trash2, UserCheck } from "lucide-react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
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

  useEffect(() => {
    if (!db) return;
    Promise.all([db.workspaceStates.count(), db.syncQueue.count()]).then(
      ([states, queue]) => setLocalStats({ states, queue })
    );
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Account &amp; Storage Settings
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Manage your user profile, password security, and local IndexedDB
          persistence cache.
        </p>
      </div>

      {/* Profile Form */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <UserCheck className="h-4 w-4 text-blue-400" />
          Profile Details
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="settings-name"
              className="block text-xs font-medium text-slate-400 mb-1.5"
            >
              Full Name
            </label>
            <input
              id="settings-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="settings-email"
              className="block text-xs font-medium text-slate-400 mb-1.5"
            >
              Email Address
            </label>
            <input
              id="settings-email"
              type="email"
              disabled
              value={user?.email ?? ""}
              className="w-full rounded-lg border border-slate-800 bg-[#080c14]/60 px-3 py-2 text-sm text-slate-500"
            />
          </div>
        </div>

        {profileMsg && (
          <p className="text-xs text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {profileMsg}
          </p>
        )}
        {profileErr && <p className="text-xs text-red-400">{profileErr}</p>}

        <button
          type="submit"
          className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
        >
          Save Profile
        </button>
      </form>

      {/* Change Password */}
      <form
        onSubmit={handleChangePassword}
        className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <KeyRound className="h-4 w-4 text-blue-400" />
          Change Password
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="current-pw"
              className="block text-xs font-medium text-slate-400 mb-1.5"
            >
              Current Password
            </label>
            <input
              id="current-pw"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="new-pw"
              className="block text-xs font-medium text-slate-400 mb-1.5"
            >
              New Password
            </label>
            <input
              id="new-pw"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-slate-800 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {pwMsg && <p className="text-xs text-emerald-400">{pwMsg}</p>}
        {pwErr && <p className="text-xs text-red-400">{pwErr}</p>}

        <button
          type="submit"
          className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
        >
          Update Password
        </button>
      </form>

      {/* IndexedDB Cache */}
      <div className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Database className="h-4 w-4 text-blue-400" />
            Local IndexedDB Persistence (Dexie)
          </div>
          <p className="text-xs text-slate-400">
            Cached workspace states: {localStats.states} &middot; Queued sync
            operations: {localStats.queue}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleClearLocalCache()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear Local Cache
        </button>
      </div>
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
