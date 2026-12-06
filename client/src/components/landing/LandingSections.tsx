"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  GitBranch,
  HardDrive,
  Laptop,
  Layers,
  Monitor,
  RefreshCw,
  ShieldCheck,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/utils";

const OVERVIEW_POINTS = [
  {
    title: "UI and scroll coordinates",
    detail:
      "Restores active tabs, open side panels, selected widgets, and your exact scroll position",
  },
  {
    title: "Unsaved drafts and formulas",
    detail:
      "Preserves in-progress calculator expressions, table cell edits, and scratchpad notes",
  },
  {
    title: "Offline operation queue",
    detail:
      "Stores mutations in IndexedDB first and replays them in order when connectivity returns",
  },
  {
    title: "Auditable revision history",
    detail:
      "Records snapshots and conflict resolutions so every workspace checkpoint stays traceable",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Capture operational context",
    description:
      "As you arrange widgets, edit charts, switch tabs, or type draft formulas, StateSync captures your working state without interrupting the canvas.",
  },
  {
    step: "02",
    title: "Persist locally, then sync",
    description:
      "Every change writes to IndexedDB first, then pushes an idempotent revisioned operation over Socket.IO or HTTP to MongoDB Atlas.",
  },
  {
    step: "03",
    title: "Reconstruct on any device",
    description:
      "Sign in from another browser to restore your layout, active inspector selection, scroll offset, and pending drafts—not just saved files.",
  },
];

const CAPABILITIES = [
  {
    icon: Layers,
    title: "Interactive widget builder",
    description:
      "Drag-and-drop grid with text notes, bar/line/pie charts, editable tables, calculator, and task checklists.",
  },
  {
    icon: RefreshCw,
    title: "Revision-based sync",
    description:
      "Deterministic state revisions and Socket.IO broadcasts keep active devices aligned in real time.",
  },
  {
    icon: HardDrive,
    title: "IndexedDB + Dexie queue",
    description:
      "Work continues offline with a durable local operation log that replays safely on reconnection.",
  },
  {
    icon: Activity,
    title: "Session recovery center",
    description:
      "Detects interrupted browser sessions and restores previous snapshots or workflow stages cleanly.",
  },
  {
    icon: GitBranch,
    title: "Conflict detection and merge",
    description:
      "Auto-merges independent edits and preserves both versions for field-level resolution on overlap.",
  },
  {
    icon: ShieldCheck,
    title: "Scoped session security",
    description:
      "HttpOnly JWT cookies, bcrypt password hashing, rate-limited auth, and per-owner workspace access.",
  },
];

const RECOVERY_SCENARIOS = [
  {
    id: "desktop",
    label: "1. Active on workstation",
    device: "Chrome on macOS",
    status: "Captured locally",
    dotClass: "bg-[#3b82f6]",
    workspace: "Q4 revenue operations",
    revision: "rev 42",
    scrollY: "418 px",
    activeTab: "Builder",
    selectedWidget: "Regional margin chart",
    unsavedDraft: "125000 * 0.24 = 30000",
    note: "State capture records widget order, selected inspector panel, scroll offset, and draft inputs.",
  },
  {
    id: "interrupted",
    label: "2. Offline drop",
    device: "Connection interrupted",
    status: "2 ops queued in IndexedDB",
    dotClass: "bg-[#e5a93c]",
    workspace: "Q4 revenue operations",
    revision: "rev 42 + 2 queued",
    scrollY: "418 px",
    activeTab: "Builder",
    selectedWidget: "Regional margin chart",
    unsavedDraft: "125000 * 0.26 = 32500 (local)",
    note: "Pending edits remain stored in IndexedDB with unique operation IDs until connectivity returns.",
  },
  {
    id: "resumed",
    label: "3. Restored on laptop",
    device: "Edge on Windows",
    status: "Synchronized",
    dotClass: "bg-[#4cc38a]",
    workspace: "Q4 revenue operations",
    revision: "rev 44",
    scrollY: "418 px",
    activeTab: "Builder",
    selectedWidget: "Regional margin chart",
    unsavedDraft: "125000 * 0.26 = 32500",
    note: "Queued operations replay in order and reconstruct the exact working state on the second device.",
  },
];

export function LandingSections() {
  const [activeScenarioId, setActiveScenarioId] = useState<string>("desktop");
  const activeScenario =
    RECOVERY_SCENARIOS.find((item) => item.id === activeScenarioId) ??
    RECOVERY_SCENARIOS[0];

  return (
    <main className="flex-1 bg-[#f5f7fa] text-[#111827]">
      {/* Hero */}
      <section className="border-b border-[#111827]/[0.08]">
        <div className="mx-auto max-w-7xl px-6 pt-16 pb-20 lg:px-8 lg:pt-24 lg:pb-24">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-6">
              <h1 className="text-4xl font-medium tracking-[-0.025em] text-[#111827] sm:text-5xl lg:text-[52px] lg:leading-[1.06]">
                Your workspace. Your progress. Anywhere
              </h1>

              <p className="max-w-lg text-lg leading-[1.6] text-[#4b5565]">
                StateSync Studio captures, synchronizes, and restores your
                working sessions across devices, so you can continue where you
                left off after restarts, crashes, or network drops.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/register"
                  className="inline-flex h-11 items-center justify-center rounded-[10px] bg-[#111827] px-5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#1f2937]"
                >
                  Get started
                </Link>
                <a
                  href="#capabilities"
                  className="inline-flex h-11 items-center justify-center rounded-[10px] border border-[#111827]/12 bg-white px-5 text-sm font-medium text-[#111827] transition-colors duration-150 hover:bg-[#eceff4]"
                >
                  Explore features
                </a>
              </div>
            </div>

            {/* Product Visual: Crafted Graphite Workspace Window */}
            <div className="lg:col-span-7">
              <div className="rounded-[20px] border border-[#111827]/[0.08] bg-[#141415] p-5 text-[#ededed] shadow-[0_12px_32px_rgba(17,24,39,0.08)]">
                {/* Window Top Chrome */}
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-[#ededed]">
                      Q4 revenue operations
                    </span>
                    <span className="font-mono text-xs text-[#85858b] tabular-nums">
                      rev 42
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-[#a1a1a6]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#4cc38a]" />
                    <span>Synced</span>
                  </div>
                </div>

                {/* Workspace Grid Moment */}
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
                  {/* Primary Chart Card */}
                  <div className="sm:col-span-8 rounded-xl border border-white/[0.08] bg-[#19191b] p-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#ededed]">
                        Monthly revenue vs target
                      </span>
                      <span className="font-mono text-[#a1a1a6] tabular-nums">
                        $72,400 Dec
                      </span>
                    </div>

                    <div className="mt-4 h-36 w-full">
                      <svg
                        viewBox="0 0 360 120"
                        className="h-full w-full overflow-visible"
                        role="img"
                        aria-label="Revenue trend chart"
                      >
                        {/* Quiet grid lines */}
                        <line x1="0" y1="24" x2="360" y2="24" stroke="rgba(237,237,237,0.06)" />
                        <line x1="0" y1="60" x2="360" y2="60" stroke="rgba(237,237,237,0.06)" />
                        <line x1="0" y1="96" x2="360" y2="96" stroke="rgba(237,237,237,0.06)" />

                        {/* Muted baseline series */}
                        <path
                          d="M 8 92 L 78 84 L 148 76 L 218 68 L 288 58 L 352 48"
                          fill="none"
                          stroke="#52525b"
                          strokeWidth="1.75"
                          strokeDasharray="4 4"
                        />

                        {/* Primary Cobalt series */}
                        <path
                          d="M 8 88 C 44 82, 54 70, 78 68 C 110 66, 120 74, 148 58 C 180 40, 192 50, 218 42 C 250 32, 264 34, 288 26 C 318 16, 334 18, 352 14"
                          fill="none"
                          stroke="#3b82f6"
                          strokeWidth="2.25"
                          strokeLinecap="round"
                        />

                        <circle cx="352" cy="14" r="3.5" fill="#3b82f6" />
                      </svg>
                    </div>

                    <div className="mt-2 flex justify-between font-mono text-[11px] text-[#85858b]">
                      <span>Jul</span>
                      <span>Aug</span>
                      <span>Sep</span>
                      <span>Oct</span>
                      <span>Nov</span>
                      <span>Dec</span>
                    </div>
                  </div>

                  {/* Captured State Side Card */}
                  <div className="sm:col-span-4 rounded-xl border border-white/[0.08] bg-[#19191b] p-4 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <span className="text-xs font-medium text-[#ededed]">
                        Captured context
                      </span>
                      <dl className="space-y-2.5 text-xs">
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#85858b]">Active tab</dt>
                          <dd className="text-[#ededed]">Builder</dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#85858b]">Scroll</dt>
                          <dd className="font-mono text-[#ededed] tabular-nums">
                            418px
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-[#85858b]">Stage</dt>
                          <dd className="text-[#ededed]">Review</dd>
                        </div>
                      </dl>
                    </div>

                    <div className="rounded-lg border border-white/[0.08] bg-[#232325] p-2.5">
                      <span className="block text-[11px] text-[#85858b]">
                        Draft formula
                      </span>
                      <span className="mt-1 block font-mono text-xs text-[#ededed] tabular-nums">
                        125000 * 0.24
                      </span>
                    </div>
                  </div>
                </div>

                {/* Device Handoff Strip */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#19191b] px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2 text-[#a1a1a6]">
                    <Laptop className="h-4 w-4 text-[#85858b]" strokeWidth={1.5} />
                    <span>Edge on Windows &middot; Restored at rev 42</span>
                  </div>
                  <span className="font-mono text-[#85858b] tabular-nums">
                    4 widgets positioned
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Overview */}
      <section id="overview" className="border-b border-[#111827]/[0.08] bg-white py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="text-3xl font-medium tracking-[-0.02em] text-[#111827]">
                Documents save data. StateSync saves your session
              </h2>
              <p className="text-base leading-[1.6] text-[#4b5565]">
                When a browser closes, a tab crashes, or you move from a desk
                monitor to a laptop, ordinary web apps lose your place.
                StateSync reconstructs the working state you left behind.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {OVERVIEW_POINTS.map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-[#111827]/[0.08] bg-[#f5f7fa] p-5 space-y-1.5"
                >
                  <h3 className="text-sm font-medium text-[#111827]">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#4b5565]">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-b border-[#111827]/[0.08] py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-3xl font-medium tracking-[-0.02em] text-[#111827]">
              How session continuity works
            </h2>
            <p className="text-base text-[#4b5565]">
              Built from Zustand state capture and IndexedDB persistence through
              to Socket.IO and MongoDB Atlas.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-[#111827]/[0.08] bg-white p-6 space-y-3"
              >
                <span className="font-mono text-xs text-[#6b7487] tabular-nums">
                  {item.step}
                </span>
                <h3 className="text-base font-medium text-[#111827]">
                  {item.title}
                </h3>
                <p className="text-sm leading-relaxed text-[#4b5565]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section id="capabilities" className="border-b border-[#111827]/[0.08] bg-white py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-3xl font-medium tracking-[-0.02em] text-[#111827]">
              Core capabilities
            </h2>
            <p className="text-base text-[#4b5565]">
              Every layer of the workspace is backed by persistent storage and
              deterministic revision control.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-xl border border-[#111827]/[0.08] bg-[#f5f7fa] p-6 space-y-3"
                >
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#111827]/[0.08] bg-white text-[#4b5565]">
                    <Icon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-medium text-[#111827]">
                    {cap.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#4b5565]">
                    {cap.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Cross-Device Recovery Walkthrough */}
      <section id="recovery-demo" className="border-b border-[#111827]/[0.08] py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-3xl font-medium tracking-[-0.02em] text-[#111827]">
                Inspect a cross-device handoff
              </h2>
              <p className="text-sm text-[#4b5565]">
                Step through how StateSync preserves active context when a
                connection drops and resumes elsewhere.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {RECOVERY_SCENARIOS.map((scenario) => (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => setActiveScenarioId(scenario.id)}
                  className={cn(
                    "h-9 rounded-lg border px-3.5 text-xs font-medium transition-colors duration-150 cursor-pointer",
                    activeScenarioId === scenario.id
                      ? "border-[#111827] bg-[#111827] text-white"
                      : "border-[#111827]/12 bg-white text-[#4b5565] hover:text-[#111827]"
                  )}
                >
                  {scenario.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-[#111827]/[0.08] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#111827]/[0.08] pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#111827]/[0.08] bg-[#f5f7fa] text-[#4b5565]">
                  {activeScenario.id === "interrupted" ? (
                    <WifiOff className="h-4 w-4" strokeWidth={1.5} />
                  ) : activeScenario.id === "resumed" ? (
                    <Laptop className="h-4 w-4" strokeWidth={1.5} />
                  ) : (
                    <Monitor className="h-4 w-4" strokeWidth={1.5} />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-[#111827]">
                    {activeScenario.device}
                  </p>
                  <p className="text-xs text-[#6b7487]">
                    Workspace: {activeScenario.workspace}
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 text-xs font-medium text-[#4b5565]">
                <span className={cn("h-1.5 w-1.5 rounded-full", activeScenario.dotClass)} />
                <span>{activeScenario.status}</span>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[#111827]/[0.08] bg-[#f5f7fa] p-4">
                <p className="text-xs text-[#6b7487]">Revision</p>
                <p className="mt-1 font-mono text-sm font-medium text-[#111827] tabular-nums">
                  {activeScenario.revision}
                </p>
              </div>
              <div className="rounded-xl border border-[#111827]/[0.08] bg-[#f5f7fa] p-4">
                <p className="text-xs text-[#6b7487]">Tab and scroll</p>
                <p className="mt-1 text-sm font-medium text-[#111827] tabular-nums">
                  {activeScenario.activeTab} ({activeScenario.scrollY})
                </p>
              </div>
              <div className="rounded-xl border border-[#111827]/[0.08] bg-[#f5f7fa] p-4">
                <p className="text-xs text-[#6b7487]">Selected widget</p>
                <p className="mt-1 text-sm font-medium text-[#111827]">
                  {activeScenario.selectedWidget}
                </p>
              </div>
              <div className="rounded-xl border border-[#111827]/[0.08] bg-[#f5f7fa] p-4">
                <p className="text-xs text-[#6b7487]">Unsaved draft</p>
                <p className="mt-1 font-mono text-sm font-medium text-[#2563eb] tabular-nums">
                  {activeScenario.unsavedDraft}
                </p>
              </div>
            </div>

            <p className="mt-5 text-sm text-[#4b5565]">{activeScenario.note}</p>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-5xl px-6 lg:px-8">
          <div className="rounded-2xl border border-[#111827]/[0.08] bg-[#f5f7fa] px-8 py-12 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl font-medium tracking-[-0.02em] text-[#111827]">
                Start building in StateSync Studio
              </h2>
              <p className="text-sm text-[#4b5565]">
                Create an account to open the Graphite workspace editor and test
                cross-device state recovery firsthand.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/register"
                className="inline-flex h-11 items-center justify-center rounded-[10px] bg-[#111827] px-5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#1f2937]"
              >
                Create account
              </Link>
              <Link
                href="/login"
                className="inline-flex h-11 items-center justify-center rounded-[10px] border border-[#111827]/12 bg-white px-5 text-sm font-medium text-[#111827] transition-colors duration-150 hover:bg-[#eceff4]"
              >
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
