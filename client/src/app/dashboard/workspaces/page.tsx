"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Edit3, FolderPlus } from "lucide-react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { Button } from "@/components/ui/Button";
import {
  EmptyPanel,
  PageHeader,
  SurfaceCard,
} from "@/components/ui/ConsolePrimitives";
import { HoldButton } from "@/components/ui/HoldButton";
import { SearchBar } from "@/components/ui/SearchBar";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { CardGridSkeleton } from "@/components/ui/Skeleton";
import { ApiClientError } from "@/lib/api";
import { syncClientService } from "@/services/syncClientService";
import { workspaceService } from "@/services/workspaceService";
import type { WorkspaceSummary, WorkspaceTemplate } from "@/types/workspace";

function WorkspacesContent() {
  const router = useRouter();
  const [workspaces, setWorkspaces] = useState<WorkspaceSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [template, setTemplate] = useState<WorkspaceTemplate>("analytics");
  const [creating, setCreating] = useState(false);

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const loadWorkspaces = useCallback(async (silent = false) => {
    if (!silent) {
      setLoading(true);
      setError(null);
    }
    try {
      const res = await workspaceService.listWorkspaces();
      setWorkspaces(res.workspaces);
      if (silent) setError(null);
    } catch (err) {
      if (!silent) {
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Failed to load workspaces"
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    workspaceService
      .listWorkspaces()
      .then((res) => {
        if (active) setWorkspaces(res.workspaces);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Failed to load workspaces"
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const unsubscribe = syncClientService.onWorkspacesUpdated(() => {
      void loadWorkspaces(true);
    });

    const handleResumeSync = () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        void loadWorkspaces(true);
      }
    };

    window.addEventListener("focus", handleResumeSync);
    document.addEventListener("visibilitychange", handleResumeSync);
    const intervalId = window.setInterval(handleResumeSync, 5000);

    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener("focus", handleResumeSync);
      document.removeEventListener("visibilitychange", handleResumeSync);
      window.clearInterval(intervalId);
    };
  }, [loadWorkspaces]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setCreating(true);
    setError(null);
    try {
      const res = await workspaceService.createWorkspace({
        name: name.trim(),
        description: description.trim(),
        template,
      });
      router.push(`/dashboard/workspaces/${res.workspace.id}`);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to create workspace"
      );
      setCreating(false);
    }
  };

  const handleRename = async (id: string) => {
    if (!renameValue.trim()) return;
    try {
      await workspaceService.updateWorkspace(id, { name: renameValue.trim() });
      setRenamingId(null);
      void loadWorkspaces();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to rename workspace"
      );
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await workspaceService.deleteWorkspace(id);
      setWorkspaces((prev) => prev.filter((w) => w.id !== id));
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to delete workspace"
      );
    }
  };

  const filtered = workspaces.filter(
    (w) =>
      w.name.toLowerCase().includes(search.toLowerCase()) ||
      w.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="My workspaces"
        description="Create, organize, and open interactive dashboards backed by MongoDB Atlas and IndexedDB"
        actions={
          <Button
            type="button"
            variant="dark-primary"
            size="md"
            onClick={() => setShowCreate((prev) => !prev)}
          >
            <FolderPlus className="h-4 w-4" strokeWidth={1.5} />
            New workspace
          </Button>
        }
      />

      {error && (
        <div className="rounded-2xl border border-[#e5484d]/30 bg-[#e5484d]/10 px-4 py-3 text-sm text-[#e5484d]">
          {error}
        </div>
      )}

      {showCreate && (
        <SurfaceCard className="space-y-4">
          <h2 className="text-base font-medium text-white">
            Create new workspace
          </h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="ws-name"
                  className="block text-[13px] font-medium text-[#a8a8a8]"
                >
                  Workspace name
                </label>
                <input
                  id="ws-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Q4 revenue operations"
                  className="h-10 w-full rounded-xl border border-[#2a2a2a] bg-[#0a0a0a] px-3.5 text-sm text-white placeholder:text-[#6e6e73] focus:border-[#3b9eff] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e8eff]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="ws-desc"
                  className="block text-[13px] font-medium text-[#a8a8a8]"
                >
                  Description
                </label>
                <input
                  id="ws-desc"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Executive metrics and forecast workspace"
                  className="h-10 w-full rounded-xl border border-[#2a2a2a] bg-[#0a0a0a] px-3.5 text-sm text-white placeholder:text-[#6e6e73] focus:border-[#3b9eff] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e8eff]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-[13px] font-medium text-[#a8a8a8]">
                Template
              </span>
              <SegmentedControl
                surface="dark"
                size="md"
                value={template}
                onChange={setTemplate}
                options={[
                  { value: "analytics", label: "Analytics suite" },
                  { value: "operations", label: "Operations console" },
                  { value: "blank", label: "Blank canvas" },
                ]}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="dark-secondary"
                size="sm"
                onClick={() => setShowCreate(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="dark-primary"
                size="sm"
                isLoading={creating}
              >
                Create and open
              </Button>
            </div>
          </form>
        </SurfaceCard>
      )}

      <SearchBar
        surface="dark"
        value={search}
        onChange={setSearch}
        placeholder="Search workspaces"
        className="max-w-sm"
      />

      {loading ? (
        <CardGridSkeleton count={3} />
      ) : filtered.length === 0 ? (
        <EmptyPanel
          title={
            workspaces.length === 0
              ? "No workspaces yet"
              : "No matching workspaces"
          }
          description="Select New workspace to create an interactive dashboard canvas"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((ws) => (
            <div
              key={ws.id}
              className="rounded-2xl border border-white/[0.1] bg-[#080a0f]/85 overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] flex flex-col justify-between transition-colors duration-200 hover:border-white/[0.16]"
            >
              <div className="p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  {renamingId === ws.id ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <input
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        className="h-8 flex-1 rounded-full border border-[#3b82f6] bg-[#0a0a0a] px-3 text-sm text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleRename(ws.id)}
                        className="h-8 whitespace-nowrap shrink-0 rounded-full bg-white px-3 text-[11px] sm:text-xs font-medium text-[#0a0a0a] cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <h3 className="text-base font-medium text-white truncate">
                      {ws.name}
                    </h3>
                  )}

                  <span className="font-mono text-xs text-[#6e6e73] tabular-nums shrink-0">
                    rev {ws.revision ?? ws.currentRevision}
                  </span>
                </div>

                <p className="text-xs text-[#8e8e93] line-clamp-2">
                  {ws.description || `${ws.template} template`}
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-3 text-xs text-[#6e6e73] tabular-nums">
                  <span>{ws.widgetCount} widgets</span>
                  <span className="capitalize">
                    {ws.workflowStage ?? "building"}
                  </span>
                  {(ws.openConflictCount ?? 0) > 0 && (
                    <span className="text-[#e5484d]">
                      {ws.openConflictCount} conflict(s)
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2a2a2a] bg-[#0a0a0a]/60 px-4 py-3">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(ws.id);
                      setRenameValue(ws.name);
                    }}
                    aria-label={`Rename ${ws.name}`}
                    className="rounded-full p-1.5 text-[#6e6e73] hover:bg-[#1f1f1f] hover:text-white cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </button>
                  <HoldButton
                    surface="dark"
                    variant="danger"
                    label="Delete"
                    holdingLabel="Hold..."
                    onConfirm={() => void handleDelete(ws.id)}
                    className="h-7 px-2.5"
                  />
                </div>

                <Link
                  href={`/dashboard/workspaces/${ws.id}`}
                  className="inline-flex h-8 items-center whitespace-nowrap shrink-0 rounded-full bg-white px-3 sm:px-3.5 text-[11px] sm:text-xs font-medium text-[#0a0a0a] hover:bg-[#ededed] transition-colors duration-150"
                >
                  Open editor
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function WorkspacesPage() {
  return (
    <AuthenticatedShell>
      <WorkspacesContent />
    </AuthenticatedShell>
  );
}
