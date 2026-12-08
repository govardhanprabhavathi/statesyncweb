"use client";

import React, { Suspense } from "react";
import { useParams } from "next/navigation";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { WorkspaceEditorClient } from "@/components/editor/WorkspaceEditorClient";
import { WorkspaceEditorSkeleton } from "@/components/ui/Skeleton";

function WorkspaceEditorContent() {
  const params = useParams<{ id: string }>();
  const workspaceId = params?.id ?? "";

  if (!workspaceId) return <WorkspaceEditorSkeleton />;
  return <WorkspaceEditorClient workspaceId={workspaceId} />;
}

export default function WorkspaceEditorPage() {
  return (
    <AuthenticatedShell>
      <Suspense fallback={<WorkspaceEditorSkeleton />}>
        <WorkspaceEditorContent />
      </Suspense>
    </AuthenticatedShell>
  );
}
