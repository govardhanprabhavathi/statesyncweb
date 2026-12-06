"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Edit3, FolderPlus, Search, Trash2 } from "lucide-react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
import { Button } from "@/components/ui/Button";
import {
  EmptyPanel,
  PageHeader,
  SurfaceCard,
} from "@/components/ui/ConsolePrimitives";
import { ApiClientError } from "@/lib/api";
import { cn } from "@/lib/utils";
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

  const loadWorkspaces = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await workspaceService.listWorkspaces();
      setWorkspaces(res.workspaces);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to load workspaces"
      );
    } finally {
      setLoading(false);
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
    return () => {
      active = false;
    };
  }, []);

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

  const handleDelete = async (id: string, wsName: string) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Delete workspace "${wsName}" and all its snapshots?`)
    ) {
      return;
    }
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
        <div className="rounded-xl border border-[#e5484d]/30 bg-[#e5484d]/10 px-4 py-3 text-sm text-[#e5484d]">
          {error}
        </div>
      )}

      {showCreate && (
        <SurfaceCard className="space-y-4">
          <h2 className="text-base font-medium text-[#ededed]">
            Create new workspace
          </h2>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="ws-name"
                  className="block text-[13px] font-medium text-[#a1a1a6]"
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
                  className="h-10 w-full rounded-lg border border-white/[0.08] bg-[#232325] px-3 text-sm text-[#ededed] placeholder:text-[#85858b] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="ws-desc"
                  className="block text-[13px] font-medium text-[#a1a1a6]"
                >
                  Description
                </label>
                <input
                  id="ws-desc"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Executive metrics and forecast workspace"
                  className="h-10 w-full rounded-lg border border-white/[0.08] bg-[#232325] px-3 text-sm text-[#ededed] placeholder:text-[#85858b] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-[13px] font-medium text-[#a1a1a6]">
                Starting template
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    {
                      id: "analytics",
                      title: "Analytics suite",
                      desc: "Bar and pie charts, notes, margin calculator",
                    },
                    {
                      id: "operations",
                      title: "Operations console",
                      desc: "Task checklist, line chart, regional table",
                    },
                    {
                      id: "blank",
                      title: "Blank canvas",
                      desc: "Start empty and add widgets manually",
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTemplate(item.id)}
                    className={cn(
                      "rounded-xl border p-4 text-left transition-colors duration-150 cursor-pointer",
                      template === item.id
                        ? "border-[#3b82f6] bg-[#232325]"
                        : "border-white/[0.08] bg-[#141415] hover:bg-[#1f1f22]"
                    )}
                  >
                    <p className="text-sm font-medium text-[#ededed]">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-[#85858b]">{item.desc}</p>
                  </button>
                ))}
              </div>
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

      <div className="relative max-w-sm">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#85858b]"
          strokeWidth={1.5}
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search"
          aria-label="Search workspaces"
          className="h-9 w-full rounded-lg border border-white/[0.08] bg-[#19191b] pl-9 pr-3 text-sm text-[#ededed] placeholder:text-[#85858b] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6]"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 rounded-xl border border-white/[0.08] bg-[#19191b]"
            />
          ))}
        </div>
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
              className="rounded-xl border border-white/[0.08] bg-[#19191b] p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  {renamingId === ws.id ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <input
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        className="h-8 flex-1 rounded-lg border border-[#3b82f6] bg-[#232325] px-2.5 text-sm text-[#ededed] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleRename(ws.id)}
                        className="h-8 rounded-lg bg-[#ededed] px-2.5 text-xs font-medium text-[#141415] cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <h3 className="text-base font-medium text-[#ededed] truncate">
                      {ws.name}
                    </h3>
                  )}

                  <span className="font-mono text-xs text-[#85858b] tabular-nums shrink-0">
                    rev {ws.revision ?? ws.currentRevision}
                  </span>
                </div>

                <p className="text-xs text-[#a1a1a6] line-clamp-2">
                  {ws.description || `${ws.template} template`}
                </p>

                <div className="pt-1 flex flex-wrap items-center gap-3 text-xs text-[#85858b] tabular-nums">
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

              <div className="flex items-center justify-between border-t border-white/[0.08] pt-3">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(ws.id);
                      setRenameValue(ws.name);
                    }}
                    aria-label={`Rename ${ws.name}`}
                    className="rounded-lg p-1.5 text-[#85858b] hover:bg-[#232325] hover:text-[#ededed] cursor-pointer"
                  >
                    <Edit3 className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(ws.id, ws.name)}
                    aria-label={`Delete ${ws.name}`}
                    className="rounded-lg p-1.5 text-[#85858b] hover:bg-[#e5484d]/10 hover:text-[#e5484d] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>

                <Link
                  href={`/dashboard/workspaces/${ws.id}`}
                  className="inline-flex h-8 items-center rounded-lg border border-white/[0.08] bg-[#232325] px-3 text-xs font-medium text-[#ededed] hover:bg-[#2c2c30] transition-colors duration-150"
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
