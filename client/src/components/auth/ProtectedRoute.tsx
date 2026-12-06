"use client";

import React, { Suspense, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-[#080c14] text-slate-100 flex">
      <aside className="hidden lg:flex w-64 flex-col border-r border-slate-800/80 bg-[#0b111d] p-5 space-y-6">
        <div className="h-9 w-40 rounded-lg bg-slate-800/80 animate-pulse" />
        <div className="space-y-2.5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-10 w-full rounded-lg bg-slate-800/60 animate-pulse"
            />
          ))}
        </div>
      </aside>
      <div className="flex-1 flex flex-col">
        <header className="h-16 border-b border-slate-800/80 bg-[#0b111d]/80 px-6 flex items-center justify-between">
          <div className="h-9 w-64 rounded-lg bg-slate-800/70 animate-pulse" />
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-slate-800/70 animate-pulse" />
            <div className="h-9 w-28 rounded-lg bg-slate-800/70 animate-pulse" />
          </div>
        </header>
        <main className="p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
          <div className="h-24 w-full rounded-xl bg-slate-900/90 border border-slate-800/80 animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-32 rounded-xl bg-slate-900/90 border border-slate-800/80 animate-pulse"
              />
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}

function ProtectedRouteInner({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const nextParam = pathname ? `?redirect=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${nextParam}`);
    }
  }, [isLoading, isAuthenticated, pathname, router]);

  if (isLoading || !isAuthenticated) {
    return <DashboardSkeleton />;
  }

  return <>{children}</>;
}

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <ProtectedRouteInner>{children}</ProtectedRouteInner>
    </Suspense>
  );
}
