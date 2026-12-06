"use client";

import React, { Suspense, useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-[#141415] text-[#ededed] flex">
      <aside className="hidden lg:flex w-64 flex-col border-r border-white/[0.08] bg-[#0f0f10] p-4 space-y-6">
        <div className="h-8 w-36 rounded-lg bg-[#19191b]" />
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-9 w-full rounded-lg bg-[#19191b]" />
          ))}
        </div>
      </aside>
      <div className="flex-1 flex flex-col">
        <header className="h-14 border-b border-white/[0.08] bg-[#141415] px-6 flex items-center justify-between">
          <div className="h-6 w-40 rounded-md bg-[#19191b]" />
          <div className="h-8 w-28 rounded-lg bg-[#19191b]" />
        </header>
        <main className="p-6 lg:p-8 space-y-6 max-w-[1440px] w-full mx-auto">
          <div className="h-16 w-full rounded-xl bg-[#19191b] border border-white/[0.08]" />
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-28 rounded-xl bg-[#19191b] border border-white/[0.08]"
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
