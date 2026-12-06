"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Edit3,
  FolderPlus,
  Layers,
  Loader2,
  Search,
  Trash2,
} from "lucide-react";
import { AuthenticatedShell } from "@/components/dashboard/AuthenticatedShell";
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

  // Create form
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [template, setTemplate] = useState<WorkspaceTemplate>("analytics");
  const [creating, setCreating] = useState(false);

  // Rename state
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            My Workspaces
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Create, organize, and launch interactive dashboards backed by
            MongoDB Atlas and IndexedDB.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreate((prev) => !prev)}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-500 cursor-pointer"
        >
          <FolderPlus className="h-4 w-4" />
          New Workspace
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-blue-500/30 bg-[#0b111d] p-5 space-y-4"
        >
          <h2 className="text-base font-semibold text-white">
            Create New Workspace
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="ws-name"
                className="block text-xs font-medium text-slate-400 mb-1.5"
              >
                Workspace Name
              </label>
              <input
                id="ws-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Q4 Revenue Operations"
                className="w-full rounded-lg border border-slate-800 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="ws-desc"
                className="block text-xs font-medium text-slate-400 mb-1.5"
              >
                Description (optional)
              </label>
              <input
                id="ws-desc"
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Executive metrics and forecast workspace"
                className="w-full rounded-lg border border-slate-800 bg-[#080c14] px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-400 mb-2">
              Starting Template
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  {
                    id: "analytics",
                    title: "Analytics Suite",
                    desc: "Bar & Pie charts, Notes, Margin Calculator",
                  },
                  {
                    id: "operations",
                    title: "Operations Console",
                    desc: "Task checklist, Line chart, Regional data table",
                  },
                  {
                    id: "blank",
                    title: "Blank Canvas",
                    desc: "Start fresh and add widgets manually",
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTemplate(item.id)}
                  className={cn(
                    "rounded-xl border p-3.5 text-left transition-colors cursor-pointer",
                    template === item.id
                      ? "border-blue-500 bg-blue-600/15"
                      : "border-slate-800 bg-[#080c14] hover:border-slate-700"
                  )}
                >
                  <p className="text-sm font-semibold text-white">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="rounded-lg border border-slate-800 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
            >
              {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Create &amp; Open Editor
            </button>
          </div>
        </form>
      )}

      {/* Search */}
      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search workspaces..."
          className="w-full rounded-lg border border-slate-800 bg-[#0b111d] py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
        />
      </div>

      {/* Workspace List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 rounded-xl border border-slate-800 bg-[#0b111d] animate-pulse"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#0b111d] p-12 text-center space-y-3">
          <Layers className="h-8 w-8 text-slate-500 mx-auto" />
          <p className="text-sm font-semibold text-white">
            {workspaces.length === 0
              ? "No workspaces yet"
              : "No workspaces match your search"}
          </p>
          <p className="text-xs text-slate-400">
            Click &ldquo;New Workspace&rdquo; to launch your first interactive
            dashboard.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((ws) => (
            <div
              key={ws.id}
              className="rounded-xl border border-slate-800/80 bg-[#0b111d] p-5 flex flex-col justify-between gap-4 hover:border-slate-700"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  {renamingId === ws.id ? (
                    <div className="flex items-center gap-1.5 flex-1">
                      <input
                        type="text"
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.target.value)}
                        className="flex-1 rounded border border-blue-500 bg-[#080c14] px-2 py-1 text-sm text-white focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleRename(ws.id)}
                        className="rounded bg-blue-600 px-2 py-1 text-xs text-white cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <h3 className="text-base font-semibold text-white truncate">
                      {ws.name}
                    </h3>
                  )}

                  <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[10px] text-blue-400 shrink-0">
                    rev {ws.revision ?? ws.currentRevision}
                  </span>
                </div>

                <p className="mt-1.5 text-xs text-slate-400 line-clamp-2">
                  {ws.description || `Initialized with ${ws.template} layout`}
                </p>

                <div className="mt-4 flex flex-wrap gap-2 text-[11px] text-slate-400">
                  <span className="rounded bg-[#080c14] border border-slate-800 px-2 py-0.5">
                    {ws.widgetCount} widgets
                  </span>
                  <span className="rounded bg-[#080c14] border border-slate-800 px-2 py-0.5 capitalize">
                    {ws.workflowStage ?? "building"}
                  </span>
                  {(ws.openConflictCount ?? 0) > 0 && (
                    <span className="rounded bg-red-500/15 border border-red-500/30 px-2 py-0.5 text-red-300">
                      {ws.openConflictCount} conflict(s)
                    </span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-800/80 pt-3">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingId(ws.id);
                      setRenameValue(ws.name);
                    }}
                    aria-label={`Rename ${ws.name}`}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(ws.id, ws.name)}
                    aria-label={`Delete ${ws.name}`}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-red-500/15 hover:text-red-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <Link
                  href={`/dashboard/workspaces/${ws.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600/15 border border-blue-500/30 px-3 py-1.5 text-xs font-medium text-blue-300 hover:bg-blue-600 hover:text-white transition-colors"
                >
                  Open Editor
                  <ArrowRight className="h-3.5 w-3.5" />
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
