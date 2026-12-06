"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  HardDrive,
  Laptop,
  Layers,
  Monitor,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/utils";

const CAPABILITIES = [
  {
    icon: Layers,
    title: "Full Operational Context",
    description:
      "Captures widget layouts, active tabs, scroll offsets, selected components, open panels, and unsaved form inputs.",
  },
  {
    icon: RefreshCw,
    title: "Revision-Based Sync",
    description:
      "Deterministic state revisions and incremental change operations keep multiple authenticated devices aligned.",
  },
  {
    icon: HardDrive,
    title: "Offline-First IndexedDB",
    description:
      "Persists local state checkpoints and pending operations in IndexedDB before remote synchronization runs.",
  },
  {
    icon: Activity,
    title: "Session Recovery Center",
    description:
      "Detects interrupted sessions after browser crashes or sudden disconnects and reconstructs your exact workflow stage.",
  },
  {
    icon: GitBranch,
    title: "Conflict Detection & Merge",
    description:
      "Compares diverging revisions field by field, auto-merges independent edits, and surfaces true conflicts clearly.",
  },
  {
    icon: ShieldCheck,
    title: "Zero-Trust Session Security",
    description:
      "HTTP-only JWT authentication, bcrypt password hashing, per-user workspace ownership, and rate-limited auth.",
  },
];

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Capture Working State",
    description:
      "As you configure widgets, switch tabs, scroll, or draft calculations, StateSync's capture engine snapshots operational metadata without slowing the UI.",
  },
  {
    step: "02",
    title: "Persist Locally & Queue Sync",
    description:
      "Every meaningful state change is stored in IndexedDB first, then queued as a unique, idempotent sync operation to Express and MongoDB Atlas.",
  },
  {
    step: "03",
    title: "Reconstruct on Any Device",
    description:
      "Sign in on another browser or device and restore not just saved files—but your exact layout, active selection, scroll position, and draft state.",
  },
];

const RECOVERY_SCENARIOS = [
  {
    id: "desktop",
    label: "1. Active on Workstation",
    device: "MacBook Pro · Chrome",
    status: "Captured locally",
    statusTone: "bg-blue-50 text-blue-700 border-blue-200",
    workspace: "Q4 Revenue Operations",
    revision: "rev_042",
    scrollY: "418 px",
    activeTab: "Analytics & Forecast",
    selectedWidget: "Widget #3 · Regional Pie Chart",
    unsavedDraft: "Margin threshold: 24.5% (unsaved formula)",
    note: "State capture engine records UI coordinates, open inspector panel, and draft inputs.",
  },
  {
    id: "interrupted",
    label: "2. Crash / Offline Drop",
    device: "Network Interrupted",
    status: "Queued in IndexedDB",
    statusTone: "bg-amber-50 text-amber-800 border-amber-200",
    workspace: "Q4 Revenue Operations",
    revision: "rev_042 + 2 pending ops",
    scrollY: "418 px",
    activeTab: "Analytics & Forecast",
    selectedWidget: "Widget #3 · Regional Pie Chart",
    unsavedDraft: "Margin threshold: 24.5% (preserved locally)",
    note: "Pending operations remain safely stored in local persistence until connectivity returns.",
  },
  {
    id: "resumed",
    label: "3. Restored on Laptop",
    device: "Windows Desktop · Edge",
    status: "Reconstructed",
    statusTone: "bg-emerald-50 text-emerald-700 border-emerald-200",
    workspace: "Q4 Revenue Operations",
    revision: "rev_044 (synced)",
    scrollY: "418 px",
    activeTab: "Analytics & Forecast",
    selectedWidget: "Widget #3 · Regional Pie Chart",
    unsavedDraft: "Margin threshold: 24.5% (ready to continue)",
    note: "Exact workspace layout, scroll offset, inspector panel, and unsaved input restored cleanly.",
  },
];

export function LandingSections() {
  const [activeScenarioId, setActiveScenarioId] = useState<string>("desktop");
  const activeScenario =
    RECOVERY_SCENARIOS.find((item) => item.id === activeScenarioId) ??
    RECOVERY_SCENARIOS[0];

  return (
    <main className="flex-1 bg-white">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-slate-50 via-white to-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_at_top,rgba(37,99,235,0.09),transparent_65%)]"
        />
        <div className="relative mx-auto max-w-7xl px-4 pt-16 pb-20 sm:px-6 lg:px-8 lg:pt-24 lg:pb-28">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/80 px-3.5 py-1 text-xs font-semibold text-blue-700">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Cross-Device Workspace Continuity Platform
              </div>

              <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
                Your workspace. Your progress.{" "}
                <span className="text-blue-600">Anywhere.</span>
              </h1>

              <p className="max-w-xl text-lg leading-relaxed text-slate-600">
                StateSync captures, synchronizes and restores your working
                sessions across devices, so you can continue exactly where you
                left off.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  href="/register"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 text-base font-medium text-white shadow-sm shadow-blue-600/25 transition-colors hover:bg-blue-700"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href="#capabilities"
                  className="inline-flex h-12 items-center justify-center rounded-lg border border-slate-300 bg-white px-6 text-base font-medium text-slate-800 transition-colors hover:bg-slate-50 hover:border-slate-400"
                >
                  Explore Features
                </a>
              </div>

              <div className="pt-4 grid grid-cols-3 gap-4 border-t border-slate-200/80 max-w-lg">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Auth Security
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    HTTP-Only JWT
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Database
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    MongoDB Atlas
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Offline Engine
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    IndexedDB + Dexie
                  </p>
                </div>
              </div>
            </div>

            {/* Product Architecture Preview Card */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xl shadow-slate-900/5">
                <div className="rounded-xl border border-slate-200 bg-slate-950 p-5 text-slate-100">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                      <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                      <span className="ml-2 text-xs font-mono text-slate-400">
                        statesync://workspace/q4-analytics
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-medium text-blue-400">
                      Preview Concept
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-lg border border-slate-800 bg-slate-900/80 p-3.5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                          <Monitor className="h-3.5 w-3.5 text-blue-400" />
                          Workstation
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          rev_042
                        </span>
                      </div>
                      <div className="mt-3 space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">Active Tab</span>
                          <span className="font-medium text-slate-200">
                            Forecast Grid
                          </span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">Scroll Offset</span>
                          <span className="font-mono text-slate-200">
                            418px
                          </span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">Open Panel</span>
                          <span className="font-medium text-blue-400">
                            Widget Inspector
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-lg border border-blue-500/30 bg-slate-900/80 p-3.5">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                          <Laptop className="h-3.5 w-3.5 text-blue-400" />
                          Secondary Device
                        </span>
                        <span className="font-mono text-[11px] text-emerald-400">
                          ready
                        </span>
                      </div>
                      <div className="mt-3 space-y-2">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">Widgets</span>
                          <span className="font-medium text-slate-200">
                            4 positioned
                          </span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">Draft Input</span>
                          <span className="font-medium text-slate-200">
                            Preserved
                          </span>
                        </div>
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">Recovery</span>
                          <span className="font-medium text-emerald-400">
                            1-Click Restore
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 rounded-lg border border-slate-800 bg-slate-900/50 px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      Operational state schema: layout + selection + form drafts
                    </span>
                    <span className="font-mono text-blue-400">Phase 1–6</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Overview */}
      <section
        id="overview"
        className="border-b border-slate-200/80 bg-white py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
                Why StateSync Studio
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-slate-950">
                Saving documents isn&apos;t enough. Your working context matters.
              </h2>
              <p className="text-base leading-relaxed text-slate-600">
                When browsers crash, Wi-Fi drops, or you switch from an office
                desktop to a laptop, ordinary apps reload an empty shell.
                StateSync Studio reconstructs your full operational environment.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                {
                  title: "UI & Scroll Coordinates",
                  detail:
                    "Restores active tabs, open sidebars, selected widgets, and exact scroll position.",
                },
                {
                  title: "Unsaved Draft & Calculations",
                  detail:
                    "Preserves in-progress widget formulas, table edits, and partially filled inputs.",
                },
                {
                  title: "Resilient to Disconnects",
                  detail:
                    "Local IndexedDB persistence keeps work intact even during extended offline periods.",
                },
                {
                  title: "Auditable Version History",
                  detail:
                    "Every checkpoint and conflict resolution event stays traceable across sessions.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-5"
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-950">
                    <CheckCircle2
                      className="h-4 w-4 text-blue-600 shrink-0"
                      aria-hidden="true"
                    />
                    {item.title}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {item.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section
        id="how-it-works"
        className="border-b border-slate-200/80 bg-slate-50/70 py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
              Architecture Flow
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
              How StateSync preserves your momentum
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Built on a layered pipeline from Zustand state management and
              IndexedDB persistence to Express, Socket.IO, and MongoDB Atlas.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-xs font-bold text-blue-700 font-mono">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-semibold text-slate-950">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section
        id="capabilities"
        className="border-b border-slate-200/80 bg-white py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
              Core Capabilities
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
              Engineered for uninterrupted dashboard workflows
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {CAPABILITIES.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-blue-300"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-950">
                    {cap.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    {cap.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Cross-Device Recovery Demonstration */}
      <section
        id="recovery-demo"
        className="border-b border-slate-200/80 bg-slate-50/70 py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">
                Cross-Device Recovery Walkthrough
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
                Inspect how session context survives disruption
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Interactive architectural walkthrough of the multi-phase
                recovery lifecycle.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {RECOVERY_SCENARIOS.map((scenario) => (
                <button
                  key={scenario.id}
                  type="button"
                  onClick={() => setActiveScenarioId(scenario.id)}
                  className={cn(
                    "rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                    activeScenarioId === scenario.id
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                  )}
                >
                  {scenario.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  {activeScenario.id === "interrupted" ? (
                    <WifiOff className="h-5 w-5 text-amber-600" />
                  ) : activeScenario.id === "resumed" ? (
                    <Smartphone className="h-5 w-5 text-blue-600" />
                  ) : (
                    <Monitor className="h-5 w-5 text-blue-600" />
                  )}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-950">
                    {activeScenario.device}
                  </p>
                  <p className="text-xs text-slate-500">
                    Workspace: {activeScenario.workspace}
                  </p>
                </div>
              </div>
              <span
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-semibold",
                  activeScenario.statusTone
                )}
              >
                {activeScenario.status}
              </span>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">Revision</p>
                <p className="mt-1 font-mono text-sm font-semibold text-slate-950">
                  {activeScenario.revision}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Active Tab &amp; Scroll
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-950">
                  {activeScenario.activeTab} ({activeScenario.scrollY})
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Selected Component
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-950">
                  {activeScenario.selectedWidget}
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <p className="text-xs font-medium text-slate-500">
                  Unsaved Draft
                </p>
                <p className="mt-1 text-sm font-semibold text-blue-700">
                  {activeScenario.unsavedDraft}
                </p>
              </div>
            </div>

            <p className="mt-5 text-sm text-slate-600">{activeScenario.note}</p>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-20 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-slate-200 bg-slate-950 px-6 py-12 text-center sm:px-12">
            <h2 className="text-3xl font-bold tracking-tight text-white">
              Start your StateSync Studio account
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-base text-slate-300">
              Create your secure account to access the dark-mode workspace
              console and prepare your environment for real-time cross-device
              state capture.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/register"
                className="inline-flex h-11 w-full sm:w-auto items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
              >
                Create Free Account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-11 w-full sm:w-auto items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-6 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-800"
              >
                Sign In to Workspace
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
