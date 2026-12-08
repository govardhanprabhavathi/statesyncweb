import React from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("skeleton-shimmer rounded-lg", className)}
    />
  );
}

export function CardGridSkeleton({
  count = 3,
  columns = "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
}: {
  count?: number;
  columns?: string;
}) {
  return (
    <div className={cn("grid gap-4", columns)}>
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-white/[0.1] bg-[#080a0f]/85 p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-4 w-14 rounded-full" />
          </div>
          <div className="space-y-2">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-4/5" />
          </div>
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/[0.08]">
            <Skeleton className="h-7 w-20 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ListRowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="rounded-2xl border border-white/[0.1] bg-[#080a0f]/80 divide-y divide-white/[0.08] overflow-hidden">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="px-4 sm:px-5 py-4 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="space-y-2 min-w-0 flex-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-14 rounded-full" />
            </div>
            <Skeleton className="h-3 w-52 max-w-full" />
          </div>
          <Skeleton className="h-8 w-22 rounded-full shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function AuthPageSkeleton() {
  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-between px-4 sm:px-6 py-6 sm:py-8">
      <div className="mx-auto w-full max-w-md">
        <Skeleton className="h-7 w-20 rounded-full" />
      </div>

      <div className="mx-auto w-full max-w-md my-6 sm:my-8">
        <div className="rounded-[28px] sm:rounded-[34px] border border-white/[0.12] bg-[#080a0f]/80 p-5 sm:p-8 space-y-6">
          <div className="space-y-3">
            <Skeleton className="h-7 w-36 rounded-full" />
            <Skeleton className="h-8 w-56" />
            <Skeleton className="h-4 w-64 max-w-full" />
          </div>
          <div className="space-y-4">
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-11 w-full rounded-xl" />
            </div>
            <Skeleton className="h-11 w-full rounded-full mt-2" />
          </div>
          <div className="pt-4 border-t border-white/[0.08] flex justify-center">
            <Skeleton className="h-4 w-44" />
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md flex justify-center">
        <Skeleton className="h-3.5 w-48" />
      </div>
    </div>
  );
}

export function DashboardContentSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-white/[0.08]">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-5 w-28 rounded-full" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-white/[0.1] bg-[#080a0f]/80 p-5 space-y-3"
          >
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-16" />
            <Skeleton className="h-3 w-32" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-white/[0.1] bg-[#080a0f]/80 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-8 w-32 rounded-full" />
            </div>
            <CardGridSkeleton count={2} columns="grid-cols-1 sm:grid-cols-2" />
          </div>
        </div>
        <div className="lg:col-span-4 space-y-6">
          <ListRowsSkeleton rows={3} />
          <ListRowsSkeleton rows={2} />
        </div>
      </div>
    </div>
  );
}

export function DashboardShellSkeleton() {
  return (
    <div className="min-h-screen bg-black text-white flex">
      <aside className="hidden lg:flex w-64 flex-col border-r border-white/[0.08] bg-black p-4 space-y-6 shrink-0">
        <Skeleton className="h-8 w-36 rounded-full" />
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-9 w-full rounded-xl" />
          ))}
        </div>
        <div className="mt-auto pt-4 border-t border-white/[0.08]">
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-white/[0.08] bg-black px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Skeleton className="lg:hidden h-8 w-8 rounded-full" />
            <Skeleton className="h-5 w-32 rounded-full" />
          </div>
          <div className="flex items-center gap-2.5">
            <Skeleton className="hidden sm:block h-8 w-32 rounded-full" />
            <Skeleton className="h-8 w-20 rounded-full" />
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <DashboardContentSkeleton />
        </main>
      </div>
    </div>
  );
}

export function WorkspaceEditorSkeleton() {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-[#2a2a2a] bg-[#161616] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded-full" />
          <div className="space-y-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
        <Skeleton className="h-9 w-72 max-w-full rounded-full" />
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-8 w-8 rounded-full" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="hidden lg:block lg:col-span-2 rounded-2xl border border-[#2a2a2a] bg-[#161616] p-3.5 space-y-2">
          <Skeleton className="h-3 w-20" />
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton key={idx} className="h-9 w-full rounded-xl" />
          ))}
        </div>

        <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-2xl border border-white/[0.1] bg-[#080a0f]/85 p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-6 w-12 rounded-full" />
              </div>
              <Skeleton className="h-28 w-full rounded-xl" />
            </div>
          ))}
        </div>

        <div className="lg:col-span-3 rounded-2xl border border-[#2a2a2a] bg-[#161616] p-4 space-y-4">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-9 w-full rounded-full" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function LandingPageSkeleton() {
  return (
    <div className="min-h-screen flex flex-col bg-black text-white">
      <header className="h-16 border-b border-white/[0.08] bg-black/75 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
        <Skeleton className="h-8 w-36 rounded-full" />
        <div className="hidden md:flex items-center gap-6">
          <Skeleton className="h-4 w-20" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Skeleton className="h-9 w-28 rounded-full" />
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-20 space-y-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10">
          <div className="lg:col-span-6 space-y-5">
            <Skeleton className="h-7 w-56 rounded-full" />
            <Skeleton className="h-16 sm:h-24 w-72 max-w-full rounded-2xl" />
            <div className="space-y-2 max-w-md">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-3/4" />
            </div>
            <div className="flex items-center gap-4 pt-2">
              <Skeleton className="h-11 w-32 rounded-full" />
              <Skeleton className="h-5 w-24" />
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-[28px] sm:rounded-[38px] border border-white/[0.12] bg-[#080a0f]/75 p-5 sm:p-8 space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-white/[0.1]">
                <Skeleton className="h-8 w-44" />
                <Skeleton className="h-7 w-20 rounded-full" />
              </div>
              <Skeleton className="h-10 w-full rounded-full" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Skeleton className="h-24 w-full rounded-2xl" />
                <Skeleton className="h-24 w-full rounded-2xl" />
              </div>
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-11 w-40 rounded-full" />
            </div>
          </div>
        </div>

        <CardGridSkeleton count={3} />
      </main>
    </div>
  );
}
