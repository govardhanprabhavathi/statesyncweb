"use client";

import React, { Suspense } from "react";
import { useParams } from "next/navigation";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { WorkspaceEditorClient } from "@/components/editor/WorkspaceEditorClient";

function WorkspaceEditorContent() {
  const params = useParams<{ id: string }>();
  const workspaceId = params?.id ?? "";

  if (!workspaceId) return null;
  return <WorkspaceEditorClient workspaceId={workspaceId} />;
}

export default function WorkspaceEditorPage() {
  return (
    <AuthenticatedShell>
      <Suspense
        fallback={
          <div className="space-y-4">
            <div className="h-14 rounded-xl bg-slate-900 border border-slate-800 animate-pulse" />
            <div className="h-64 rounded-xl bg-slate-900 border border-slate-800 animate-pulse" />
          </div>
        }
      >
        <WorkspaceEditorContent />
      </Suspense>
    </AuthenticatedShell>
  );
}
