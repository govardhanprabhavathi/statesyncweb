"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  AlertTriangle,
  Cloud,
  CloudOff,
  FolderKanban,
  GitCompareArrows,
  HardDriveDownload,
  History,
  Laptop,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Settings,
  ShieldCheck,
  User as UserIcon,
  X,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { syncClientService } from "@/services/syncClientService";
import { useWorkspaceStore } from "@/store/workspaceStore";

const NAV_LINKS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/workspaces", label: "My Workspaces", icon: FolderKanban },
  { href: "/dashboard/devices", label: "Connected Devices", icon: Laptop },
  { href: "/dashboard/recovery", label: "Recovery Center", icon: HardDriveDownload },
  { href: "/dashboard/history", label: "Version History", icon: History },
  { href: "/dashboard/conflicts", label: "Conflict Resolution", icon: GitCompareArrows },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

function ShellInner({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isOnline = useWorkspaceStore((s) => s.isOnline);
  const pendingQueueCount = useWorkspaceStore((s) => s.pendingQueueCount);
  const syncStatus = useWorkspaceStore((s) => s.syncStatus);
  const activeConflict = useWorkspaceStore((s) => s.activeConflict);

  useEffect(() => {
    if (!user) return;
    syncClientService.connect();
    void syncClientService.refreshQueueCount(user.id);
  }, [user]);

  const initials = useMemo(() => {
    if (!user) return "SS";
    const parts = user.name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return user.name.slice(0, 2).toUpperCase();
  }, [user]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      syncClientService.disconnect();
      useWorkspaceStore.getState().reset();
      await logout();
      router.replace("/login");
    } finally {
      setIsLoggingOut(false);
    }
  };

  if (!user) return null;

  const renderNav = (closeOnClick = false) => (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Workspace Navigation">
      {NAV_LINKS.map((item) => {
        const Icon = item.icon;
        const isActive =
          item.href === "/dashboard"
            ? pathname === "/dashboard"
            : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => {
              if (closeOnClick) setMobileMenuOpen(false);
            }}
            className={cn(
              "flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              isActive
                ? "bg-blue-600/15 text-blue-400 border border-blue-500/30"
                : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent"
            )}
          >
            <span className="flex items-center gap-3">
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive ? "text-blue-400" : "text-slate-400"
                )}
              />
              <span>{item.label}</span>
            </span>
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-slate-800/80 bg-[#0b111d] shrink-0">
        <div className="h-16 flex items-center px-5 border-b border-slate-800/80">
          <BrandLogo href="/dashboard" variant="dark" showTagline />
        </div>

        {renderNav()}

        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <div className="rounded-xl border border-slate-800 bg-[#0f172a]/70 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-400">Sync Engine</span>
              {isOnline ? (
                <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                  <Cloud className="h-3.5 w-3.5" />
                  Online
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-400 font-medium">
                  <CloudOff className="h-3.5 w-3.5" />
                  Offline
                </span>
              )}
            </div>

            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Queued ops</span>
              <span className="font-mono font-semibold text-blue-400">
                {pendingQueueCount}
              </span>
            </div>

            {pendingQueueCount > 0 && isOnline && (
              <button
                type="button"
                onClick={() => void syncClientService.flushQueue()}
                className="w-full mt-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-500/10 py-1.5 text-xs font-medium text-blue-300 hover:bg-blue-500/20 cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
                Replay Pending Ops
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
            <ShieldCheck className="h-3.5 w-3.5 text-blue-500 shrink-0" />
            <span>IndexedDB + Socket.IO Active</span>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-slate-800 bg-[#0b111d]">
            <div className="h-16 flex items-center justify-between px-5 border-b border-slate-800">
              <BrandLogo href="/dashboard" variant="dark" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNav(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 border-b border-slate-800/80 bg-[#0b111d]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300 hover:text-white cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-xs">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-medium",
                  !isOnline
                    ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                    : syncStatus === "conflict" || activeConflict
                      ? "border-red-500/30 bg-red-500/10 text-red-300"
                      : syncStatus === "syncing"
                        ? "border-blue-500/30 bg-blue-500/10 text-blue-300"
                        : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    !isOnline
                      ? "bg-amber-400"
                      : syncStatus === "conflict" || activeConflict
                        ? "bg-red-400"
                        : syncStatus === "syncing"
                          ? "bg-blue-400 animate-pulse"
                          : "bg-emerald-400"
                  )}
                />
                {!isOnline
                  ? `Offline Mode (${pendingQueueCount} queued)`
                  : syncStatus === "conflict" || activeConflict
                    ? "Sync Conflict"
                    : syncStatus === "syncing"
                      ? "Synchronizing..."
                      : "Real-Time Ready"}
              </span>

              {activeConflict && (
                <Link
                  href="/dashboard/conflicts"
                  className="hidden sm:inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-1 text-xs font-medium text-red-300 hover:bg-red-500/25"
                >
                  <AlertTriangle className="h-3 w-3" />
                  Resolve Conflict
                </Link>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/dashboard/settings"
              className="hidden sm:flex items-center gap-2.5 rounded-lg border border-slate-800 bg-slate-900/80 px-2.5 py-1.5 text-left hover:border-slate-700"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-blue-600 text-xs font-semibold text-white">
                {initials}
              </span>
              <span className="leading-tight">
                <span className="block text-xs font-semibold text-slate-100 max-w-[130px] truncate">
                  {user.name}
                </span>
                <span className="block text-[11px] text-slate-400 max-w-[130px] truncate">
                  {user.email}
                </span>
              </span>
            </Link>

            <Link
              href="/dashboard/settings"
              aria-label="User profile"
              className="sm:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-slate-900 text-slate-300"
            >
              <UserIcon className="h-4 w-4" />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-3 text-xs font-medium text-slate-300 transition-colors hover:border-red-500/40 hover:bg-red-500/10 hover:text-red-300 disabled:opacity-60 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {isLoggingOut ? "Signing out..." : "Logout"}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>

        <footer className="border-t border-slate-800/60 px-6 py-3 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-blue-500" />
            StateSync Studio Console
          </span>
          <span>Cross-Device State Capture &amp; Recovery</span>
        </footer>
      </div>
    </div>
  );
}

export function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <Suspense fallback={<div className="min-h-screen bg-[#080c14]" />}>
        <ShellInner>{children}</ShellInner>
      </Suspense>
    </ProtectedRoute>
  );
}
