"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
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
  User as UserIcon,
  X,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { StatusDot } from "@/components/ui/ConsolePrimitives";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { syncClientService } from "@/services/syncClientService";
import { useWorkspaceStore } from "@/store/workspaceStore";

interface NavGroup {
  label: string;
  items: Array<{
    href: string;
    label: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
      { href: "/dashboard/workspaces", label: "My workspaces", icon: FolderKanban },
    ],
  },
  {
    label: "Continuity",
    items: [
      { href: "/dashboard/devices", label: "Connected devices", icon: Laptop },
      { href: "/dashboard/recovery", label: "Recovery center", icon: HardDriveDownload },
      { href: "/dashboard/history", label: "Version history", icon: History },
      { href: "/dashboard/conflicts", label: "Conflict resolution", icon: GitCompareArrows },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/dashboard/settings", label: "Settings", icon: Settings },
    ],
  },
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
    <nav className="flex-1 px-3 py-4 overflow-y-auto" aria-label="Workspace navigation">
      {NAV_GROUPS.map((group, groupIndex) => (
        <div key={group.label} className={groupIndex === 0 ? "mt-1" : "mt-6"}>
          <p className="px-3 mb-2 text-xs font-normal text-[#85858b]">
            {group.label}
          </p>
          <div className="space-y-1">
            {group.items.map((item) => {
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
                    "flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors duration-150",
                    isActive
                      ? "bg-[#232325] font-medium text-[#ededed] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                      : "font-normal text-[#a1a1a6] hover:bg-[#19191b] hover:text-[#ededed]"
                  )}
                >
                  <span className="flex w-4 shrink-0 items-center justify-center">
                    <Icon
                      className={cn(
                        "h-4 w-4",
                        isActive ? "text-[#ededed]" : "text-[#85858b]"
                      )}
                      strokeWidth={1.5}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  const statusTone = !isOnline
    ? "warning"
    : syncStatus === "conflict" || activeConflict
      ? "negative"
      : syncStatus === "syncing"
        ? "accent"
        : "positive";

  const statusText = !isOnline
    ? `Offline · ${pendingQueueCount} queued`
    : syncStatus === "conflict" || activeConflict
      ? "Sync conflict"
      : syncStatus === "syncing"
        ? "Syncing"
        : "Connected";

  return (
    <div className="min-h-screen bg-[#141415] text-[#ededed] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-white/[0.08] bg-[#0f0f10] shrink-0">
        <div className="h-14 flex items-center px-4 border-b border-white/[0.08]">
          <BrandLogo href="/dashboard" variant="dark" />
        </div>

        {renderNav()}

        <div className="p-4 border-t border-white/[0.08] space-y-3">
          <div className="rounded-xl border border-white/[0.08] bg-[#19191b] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#85858b]">Sync queue</span>
              <span className="font-mono text-[#ededed] tabular-nums">
                {pendingQueueCount}
              </span>
            </div>
            <StatusDot tone={statusTone} label={statusText} />
            {pendingQueueCount > 0 && isOnline && (
              <button
                type="button"
                onClick={() => void syncClientService.flushQueue()}
                className="w-full h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#232325] text-xs font-medium text-[#ededed] hover:bg-[#2c2c30] cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.5} />
                Replay queued ops
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-64 flex-col border-r border-white/[0.08] bg-[#0f0f10]">
            <div className="h-14 flex items-center justify-between px-4 border-b border-white/[0.08]">
              <BrandLogo href="/dashboard" variant="dark" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-[#a1a1a6] hover:bg-[#19191b] hover:text-[#ededed] cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
            {renderNav(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 border-b border-white/[0.08] bg-[#141415]/95 backdrop-blur-sm px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#19191b] text-[#a1a1a6] hover:text-[#ededed] cursor-pointer"
            >
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            </button>

            <StatusDot tone={statusTone} label={statusText} />

            {activeConflict && (
              <Link
                href="/dashboard/conflicts"
                className="text-xs font-medium text-[#e5484d] hover:underline"
              >
                Resolve conflict
              </Link>
            )}
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/settings"
              className="hidden sm:flex items-center gap-2.5 rounded-lg border border-white/[0.08] bg-[#19191b] px-2.5 py-1 hover:bg-[#232325] transition-colors duration-150"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#232325] text-xs font-medium text-[#ededed]">
                {initials}
              </span>
              <span className="text-xs font-medium text-[#ededed] max-w-36 truncate">
                {user.name}
              </span>
            </Link>

            <Link
              href="/dashboard/settings"
              aria-label="Account settings"
              className="sm:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-[#19191b] text-[#a1a1a6]"
            >
              <UserIcon className="h-4 w-4" strokeWidth={1.5} />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/[0.08] bg-[#19191b] px-3 text-xs font-medium text-[#a1a1a6] transition-colors duration-150 hover:bg-[#232325] hover:text-[#ededed] disabled:opacity-50 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span className="hidden sm:inline">
                {isLoggingOut ? "Signing out" : "Log out"}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

export function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <Suspense fallback={<div className="min-h-screen bg-[#141415]" />}>
        <ShellInner>{children}</ShellInner>
      </Suspense>
    </ProtectedRoute>
  );
}
