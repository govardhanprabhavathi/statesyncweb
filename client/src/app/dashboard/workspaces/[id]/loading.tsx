import { Skeleton, WorkspaceEditorSkeleton } from "@/components/ui/Skeleton";

export default function WorkspaceEditorLoading() {
  return (
    <div className="min-h-screen bg-black text-white flex">
      <aside className="hidden lg:flex w-64 flex-col border-r border-white/[0.08] bg-black p-4 space-y-6 shrink-0">
        <Skeleton className="h-8 w-36 rounded-full" />
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-9 w-full rounded-xl" />
          ))}
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-white/[0.08] bg-black px-4 sm:px-6 flex items-center justify-between">
          <Skeleton className="h-5 w-32 rounded-full" />
          <Skeleton className="h-8 w-24 rounded-full" />
        </header>
        <main className="p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <WorkspaceEditorSkeleton />
        </main>
      </div>
    </div>
  );
}
