"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  GitBranch,
  HardDrive,
  Laptop,
  Layers,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { FireButton } from "@/components/ui/FireButton";
import { GrainyShimmerShape } from "@/components/ui/GrainyShimmerShape";
import { HoldButton } from "@/components/ui/HoldButton";
import {
  DARK_SHIMMER_PILL_SURFACE,
  MetallicShimmerLayers,
} from "@/components/ui/MetallicShimmer";
import { SearchBar } from "@/components/ui/SearchBar";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Stepper } from "@/components/ui/Stepper";
import { Switch } from "@/components/ui/Switch";
import { cn } from "@/lib/utils";

type DemoStage = "workstation" | "offline" | "laptop";
type CapabilityCategory = "all" | "state" | "sync" | "recovery";

const BENCHMARK_CARDS = [
  {
    metric: "280ms",
    label:
      "Debounced local IndexedDB capture via Dexie before remote sync runs, plus immediate checkpointing on pagehide.",
    variant: "sweep-left" as const,
    palette: "amber" as const,
  },
  {
    metric: "Full state",
    label:
      "Restores widget layouts, active tabs, scroll offsets, panel toggles, workflow stages, and sanitized drafts.",
    variant: "sweep-right" as const,
    palette: "cobalt-rose" as const,
  },
  {
    metric: "Zero",
    label:
      "Silent overwrites when devices reconnect—non-overlapping keys auto-merge while conflicts prompt resolution.",
    variant: "sweep-wave" as const,
    palette: "mint" as const,
  },
];

const PIPELINE_BARS = [
  { label: "Local Write", badge: "280ms", heightPct: "44%" },
  { label: "Sync Queue", badge: "750ms", heightPct: "60%" },
  { label: "MongoDB", badge: "REST", heightPct: "76%" },
  { label: "Socket.IO", badge: "Live", heightPct: "92%" },
];

const CAPABILITIES = [
  {
    icon: Layers,
    category: "state" as const,
    tag: "STATE",
    title: "Interactive dashboard builder",
    description:
      "Drag-and-drop grid with notes, bar/line/pie charts, editable tables, calculator, and task checklists.",
  },
  {
    icon: HardDrive,
    category: "state" as const,
    tag: "PERSISTENCE",
    title: "IndexedDB + Dexie queue",
    description:
      "Stores local checkpoints and pending mutations offline before attempting remote synchronization.",
  },
  {
    icon: RefreshCw,
    category: "sync" as const,
    tag: "REALTIME",
    title: "Socket.IO revision sync",
    description:
      "Authenticated WebSocket rooms broadcast state increments across active devices immediately.",
  },
  {
    icon: ShieldCheck,
    category: "sync" as const,
    tag: "SECURITY",
    title: "HttpOnly JWT and isolation",
    description:
      "Bcrypt password hashing, rate-limited authentication, and strict owner-scoped API routes.",
  },
  {
    icon: Activity,
    category: "recovery" as const,
    tag: "RECOVERY",
    title: "Interrupted session detection",
    description:
      "Detects sudden browser exits and restores previous snapshots or unsynchronized local states.",
  },
  {
    icon: GitBranch,
    category: "recovery" as const,
    tag: "CONFLICTS",
    title: "Field-level conflict merge",
    description:
      "Auto-merges independent edits and preserves diverging versions for manual field selection.",
  },
];

function CapabilityCard({
  cap,
}: {
  cap: (typeof CAPABILITIES)[number];
}) {
  const Icon = cap.icon;

  return (
    <div
      className="group isolate relative rounded-[24px] border border-white/[0.1] bg-[#060606] overflow-hidden flex flex-col justify-between transition-colors duration-300 hover:border-white/[0.16]"
    >
      <MetallicShimmerLayers />

      <div className="p-6 space-y-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.12] bg-white/[0.04] text-white transition-colors duration-300 group-hover:border-white/[0.18]">
          <Icon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-base font-medium text-white">{cap.title}</h3>
          <p className="text-sm leading-relaxed text-white/60 transition-colors duration-300 group-hover:text-white/80">
            {cap.description}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-white/[0.08] px-5 py-3 transition-colors duration-300 group-hover:border-white/[0.14]">
        <span className="rounded-full border border-white/[0.12] px-2.5 py-0.5 font-mono text-[10px] font-medium text-white/70 transition-colors duration-300 group-hover:border-white/30 group-hover:text-white">
          ACTIVE
        </span>
        <span className="text-[10px] font-medium uppercase tracking-[0.08em] text-white/45 transition-colors duration-300 group-hover:text-white/85">
          {cap.tag}
        </span>
      </div>
    </div>
  );
}

export function LandingSections() {
  const [demoStage, setDemoStage] = useState<DemoStage>("workstation");
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [demoRev, setDemoRev] = useState(42);
  const [checkpointFlash, setCheckpointFlash] = useState(false);
  const [capabilitySearch, setCapabilitySearch] = useState("");
  const [capabilityCategory, setCapabilityCategory] =
    useState<CapabilityCategory>("all");

  const effectiveOffline = simulateOffline || demoStage === "offline";
  const queuedOps = effectiveOffline ? 2 : 0;

  const handleCheckpoint = () => {
    setDemoRev((r) => r + 1);
    setCheckpointFlash(true);
    setTimeout(() => setCheckpointFlash(false), 1600);
  };

  const filteredCapabilities = CAPABILITIES.filter((cap) => {
    const matchesCategory =
      capabilityCategory === "all" || cap.category === capabilityCategory;
    const q = capabilitySearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      cap.title.toLowerCase().includes(q) ||
      cap.description.toLowerCase().includes(q) ||
      cap.tag.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  return (
    <main className="flex-1 bg-black text-white">
      {/* Asymmetric Hero over Shiny Grainy Shimmering Arcs */}
      <section
        id="hero"
        className="relative min-h-[calc(100vh-4rem)] flex items-center overflow-hidden bg-black py-16 lg:py-24"
      >
        <GrainyShimmerShape variant="hero-arcs" palette="cyan" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-black"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-8 sm:gap-12 lg:gap-10">
            {/* Left Editorial Headline */}
            <div className="lg:col-span-6 space-y-5 sm:space-y-6">
              <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] px-2.5 sm:px-3 py-1 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.06em] sm:tracking-[0.08em] text-white/75 backdrop-blur-md">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#00e5ff]" />
                <span className="truncate">Continuous Session Architecture</span>
              </div>

              <h1 className="font-editorial text-[46px] sm:text-7xl lg:text-[92px] leading-[0.88] tracking-[-0.03em] text-white">
                StateSync
                <br />
                Studio
              </h1>

              <p className="max-w-md text-sm sm:text-lg leading-relaxed text-white/65">
                Losing session context across devices is frustrating. Recovering
                unsaved work shouldn&apos;t be. Continuous capture for layouts,
                scroll offsets, and live drafts.
              </p>

              <div className="flex flex-wrap items-center gap-4 sm:gap-5 pt-2">
                <FireButton href="/register" surface="dark">
                  Get started
                </FireButton>
                <a
                  href="#findings"
                  className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs sm:text-sm font-medium text-white/80 transition-colors hover:text-white"
                >
                  <span>Learn more</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </a>
              </div>
            </div>

            {/* Right Frosted Super-Rounded Live Session Capsule floating over Shimmering Arcs */}
            <div className="lg:col-span-6 lg:pl-4">
              <div className="rounded-[28px] sm:rounded-[38px] border border-white/[0.14] bg-[#080a0f]/75 p-4 sm:p-8 backdrop-blur-2xl shadow-[0_32px_90px_rgba(0,0,0,0.8)] ring-1 ring-inset ring-white/[0.07] space-y-4 sm:space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.1] pb-4">
                  <div className="space-y-0.5">
                    <span className="block font-mono text-[10px] uppercase tracking-[0.1em] text-white/60">
                      LIVE SESSION CONSOLE
                    </span>
                    <span className="text-sm font-medium text-white">
                      Q4 revenue operations
                    </span>
                  </div>
                  <div className="flex items-center gap-2 whitespace-nowrap shrink-0 rounded-full border border-white/[0.14] bg-black/70 px-3 py-1 font-mono text-xs text-white/90 tabular-nums">
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        effectiveOffline ? "bg-[#e5a93c]" : "bg-[#4cc38a]"
                      )}
                    />
                    <span>rev {demoRev}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <span className="block text-xs text-white/70">
                    Active device view
                  </span>
                  <SegmentedControl
                    surface="dark"
                    value={demoStage}
                    onChange={(val) => {
                      setDemoStage(val);
                      if (val === "offline") setSimulateOffline(true);
                      if (val === "laptop" || val === "workstation")
                        setSimulateOffline(false);
                    }}
                    options={[
                      { value: "workstation", label: "Desktop" },
                      { value: "offline", label: "Offline" },
                      { value: "laptop", label: "Laptop" },
                    ]}
                    className="w-full justify-between border-white/[0.14] bg-black/70"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-white/[0.12] bg-black/65 p-3.5 flex flex-col justify-between gap-2.5">
                    <span className="text-[11px] font-medium text-white/65">
                      Network mode
                    </span>
                    <Switch
                      surface="dark"
                      checked={effectiveOffline}
                      onChange={(next) => {
                        setSimulateOffline(next);
                        setDemoStage(next ? "offline" : "workstation");
                      }}
                      label={effectiveOffline ? "Offline queue" : "Online sync"}
                      className="w-full"
                    />
                  </div>

                  <div className="rounded-2xl border border-white/[0.12] bg-black/65 p-3.5 flex flex-col justify-between gap-2.5">
                    <span className="text-[11px] font-medium text-white/65">
                      Checkpoint scrubber
                    </span>
                    <Stepper
                      surface="dark"
                      value={demoRev}
                      min={38}
                      max={60}
                      onChange={setDemoRev}
                      formatValue={(v) => `rev ${v}`}
                      className="w-full justify-between border-white/[0.14] bg-black/75"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-white/[0.12] bg-black/65 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-0.5 text-xs">
                    <span className="block text-white/65">
                      {effectiveOffline
                        ? `Queued locally · ${queuedOps} ops`
                        : demoStage === "laptop"
                          ? "Restored on Edge · Windows"
                          : "Synced · Chrome on macOS"}
                    </span>
                    <span className="block font-mono text-white/95 tabular-nums">
                      offset 418px · 125000 * 0.24 = 30000
                    </span>
                  </div>
                  <HoldButton
                    surface="dark"
                    variant="neutral"
                    label={checkpointFlash ? "Saved snapshot" : "Hold to save"}
                    holdingLabel="Capturing..."
                    onConfirm={handleCheckpoint}
                    className="h-9"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 pt-1">
                  <Link
                    href="/register"
                    className="inline-flex h-10 sm:h-11 items-center justify-center whitespace-nowrap shrink-0 rounded-full bg-white px-4 sm:px-6 text-xs sm:text-sm font-medium text-[#0a0a0a] transition-colors duration-150 hover:bg-[#ededed]"
                  >
                    Launch your studio
                  </Link>
                  <span className="font-mono text-[11px] text-white/60">
                    Try the controls live
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Column Key Metrics with Sweeping Colored Grainy Shimmer Shapes */}
      <section
        id="findings"
        className="bg-black py-24"
      >
        <div className="mx-auto max-w-7xl px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-3">
            <h2 className="font-editorial text-4xl sm:text-6xl tracking-[-0.02em] text-white">
              Key architecture guarantees
            </h2>
            <p className="mx-auto max-w-lg text-sm sm:text-base text-white/60">
              Built to keep every widget, tab selection, scroll position, and
              draft expression intact across crashes and devices.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {BENCHMARK_CARDS.map((card) => (
              <div
                key={card.metric}
                className="relative min-h-[360px] rounded-[32px] border border-white/[0.1] bg-[#040404] p-7 sm:p-8 overflow-hidden flex flex-col justify-between transition-colors duration-200 hover:border-white/[0.2]"
              >
                <GrainyShimmerShape
                  variant={card.variant}
                  palette={card.palette}
                />
                <div className="relative z-10 h-32" />
                <div className="relative z-10 space-y-3">
                  <div className="font-editorial text-6xl sm:text-7xl leading-none tracking-[-0.03em] text-white">
                    {card.metric}
                  </div>
                  <p className="text-sm leading-relaxed text-white/65">
                    {card.label}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2-Column Sync Pipeline Breakdown with Monochrome Stippled Pill Bars */}
      <section
        id="telemetry"
        className="bg-black py-24"
      >
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-10 lg:gap-14">
            <div className="lg:col-span-6 rounded-[24px] sm:rounded-[32px] border border-white/[0.1] bg-[#050505] p-4 sm:p-8">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {PIPELINE_BARS.map((bar) => (
                  <div key={bar.label} className="space-y-2.5 sm:space-y-3 text-center">
                    <div className="relative h-40 sm:h-64 w-full rounded-2xl border border-white/[0.08] bg-white/[0.03] overflow-hidden flex items-end p-1">
                      <div
                        className="w-full rounded-xl grain-bar-fill transition-all duration-500 flex items-start justify-center pt-2.5"
                        style={{ height: bar.heightPct }}
                      >
                        <span className="font-mono text-[11px] font-medium text-black/85 tabular-nums">
                          {bar.badge}
                        </span>
                      </div>
                    </div>
                    <span className="block text-[11px] font-medium text-white/60">
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-5">
              <span className="inline-block font-mono text-[11px] uppercase tracking-[0.1em] text-white/45">
                SYNC PIPELINE
              </span>
              <h2 className="font-editorial text-4xl sm:text-5xl leading-[1.02] tracking-[-0.02em] text-white">
                Engineered for uninterrupted multi-device work
              </h2>
              <p className="max-w-lg text-base leading-relaxed text-white/65">
                Edits write locally to IndexedDB after a 280ms debounce, queue
                at 750ms with an idempotent operation ID for MongoDB persistence
                over REST, and broadcast live to active devices via Socket.IO.
              </p>
              <div className="pt-1">
                <a
                  href="#workflow"
                  className={cn(
                    "inline-flex h-9 sm:h-10 items-center justify-center whitespace-nowrap shrink-0 rounded-full px-4 sm:px-5 text-[11px] sm:text-xs font-medium",
                    DARK_SHIMMER_PILL_SURFACE
                  )}
                >
                  <MetallicShimmerLayers compact />
                  Inspect live workspace
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Bleed Monochrome Orb Pull-Quote */}
      <section className="relative overflow-hidden bg-black py-28 sm:py-36">
        <GrainyShimmerShape variant="orb" palette="silver" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black to-transparent"
        />
        <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <blockquote className="font-editorial text-3xl sm:text-5xl leading-[1.12] tracking-[-0.02em] text-white drop-shadow-[0_2px_18px_rgba(0,0,0,0.85)]">
            &ldquo;Documents save static files. StateSync saves your exact
            momentum—every scroll offset, tab, and half-finished formula.&rdquo;
          </blockquote>
          <p className="inline-flex max-w-full rounded-full border border-white/[0.12] bg-black/55 px-3 sm:px-3.5 py-1 font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.08em] sm:tracking-[0.12em] text-white/80 backdrop-blur-sm">
            Zustand + IndexedDB + Socket.IO Revision Sync
          </p>
        </div>
      </section>

      {/* Spotlight Workspace Window + Filterable Capabilities */}
      <section
        id="workflow"
        className="bg-black py-24"
      >
        <div className="mx-auto max-w-7xl px-6 lg:px-8 space-y-16">
          {/* Spotlight Card with Opposing Violet-Cyan Shimmering Funnels */}
          <div className="space-y-8">
            <div className="text-center space-y-3">
              <h2 className="font-editorial text-4xl sm:text-6xl tracking-[-0.02em] text-white">
                Inside the workspace
              </h2>
              <p className="mx-auto max-w-lg text-sm sm:text-base text-white/60">
                Interact with the controls in the hero console and watch live
                session state update below.
              </p>
            </div>

            <div className="relative rounded-[28px] sm:rounded-[36px] border border-white/[0.12] bg-[#040404] p-3.5 sm:p-10 overflow-hidden">
              <GrainyShimmerShape variant="funnel" palette="violet-cyan" />

              <div className="relative z-10 mx-auto max-w-5xl rounded-[20px] sm:rounded-[24px] border border-white/[0.14] bg-black/80 backdrop-blur-2xl p-4 sm:p-6 shadow-[0_24px_70px_rgba(0,0,0,0.8)]">
                <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 border-b border-white/[0.08] pb-4">
                  <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                    <span className="text-sm font-medium text-white">
                      Q4 revenue operations
                    </span>
                    <span className="whitespace-nowrap shrink-0 rounded-full border border-white/[0.12] bg-white/[0.05] px-2.5 py-0.5 font-mono text-xs text-white/75 tabular-nums">
                      rev {demoRev}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-white/70">
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        effectiveOffline ? "bg-[#e5a93c]" : "bg-[#4cc38a]"
                      )}
                    />
                    <span>
                      {effectiveOffline
                        ? `Offline · ${queuedOps} queued in IndexedDB`
                        : demoStage === "laptop"
                          ? "Restored on Edge · Windows"
                          : "Synced · Chrome on macOS"}
                    </span>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-4">
                  <div className="lg:col-span-8 rounded-2xl border border-white/[0.1] bg-white/[0.03] p-5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-white">
                        Monthly revenue vs target
                      </span>
                      <span className="font-mono text-white/55 tabular-nums">
                        $72,400 Dec
                      </span>
                    </div>

                    <div className="mt-4 h-36 w-full">
                      <svg
                        viewBox="0 0 360 120"
                        className="h-full w-full overflow-visible"
                        role="img"
                        aria-label="Workspace revenue chart"
                      >
                        <line
                          x1="0"
                          y1="24"
                          x2="360"
                          y2="24"
                          stroke="rgba(255,255,255,0.08)"
                        />
                        <line
                          x1="0"
                          y1="60"
                          x2="360"
                          y2="60"
                          stroke="rgba(255,255,255,0.08)"
                        />
                        <line
                          x1="0"
                          y1="96"
                          x2="360"
                          y2="96"
                          stroke="rgba(255,255,255,0.08)"
                        />
                        <path
                          d="M 8 92 L 78 84 L 148 76 L 218 68 L 288 58 L 352 48"
                          fill="none"
                          stroke="rgba(255,255,255,0.22)"
                          strokeWidth="1.5"
                          strokeDasharray="4 4"
                        />
                        <path
                          d="M 8 88 C 44 82, 54 70, 78 68 C 110 66, 120 74, 148 58 C 180 40, 192 50, 218 42 C 250 32, 264 34, 288 26 C 318 16, 334 18, 352 14"
                          fill="none"
                          stroke="#00e5ff"
                          strokeWidth="2.25"
                          strokeLinecap="round"
                        />
                        <circle cx="352" cy="14" r="3.5" fill="#00e5ff" />
                      </svg>
                    </div>

                    <div className="mt-2 flex justify-between font-mono text-[11px] text-white/45">
                      <span>Jul</span>
                      <span>Aug</span>
                      <span>Sep</span>
                      <span>Oct</span>
                      <span>Nov</span>
                      <span>Dec</span>
                    </div>
                  </div>

                  <div className="lg:col-span-4 rounded-2xl border border-white/[0.1] bg-white/[0.03] p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-white/45">
                        CAPTURED STATE
                      </span>
                      <dl className="space-y-2.5 text-xs">
                        <div className="flex justify-between gap-2">
                          <dt className="text-white/55">Active device</dt>
                          <dd className="text-white">
                            {demoStage === "laptop"
                              ? "Windows Laptop"
                              : demoStage === "offline"
                                ? "Local Cache"
                                : "macOS Desktop"}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-white/55">Scroll offset</dt>
                          <dd className="font-mono text-white tabular-nums">
                            418 px
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-white/55">Workflow stage</dt>
                          <dd className="text-white">
                            {checkpointFlash ? "Saved" : "Review"}
                          </dd>
                        </div>
                      </dl>
                    </div>

                    <div className="rounded-xl border border-white/[0.1] bg-black/70 p-3">
                      <span className="block text-[11px] text-white/45">
                        Unsaved calculator draft
                      </span>
                      <span className="mt-1 block font-mono text-xs text-white tabular-nums">
                        125000 * 0.24 = 30000
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-2.5 text-xs">
                  <div className="flex items-center gap-2 text-white/70">
                    <Laptop className="h-4 w-4 text-white/45" strokeWidth={1.5} />
                    <span>
                      {effectiveOffline
                        ? "Local changes queued safely until connectivity returns"
                        : "Cross-device room active via Socket.IO"}
                    </span>
                  </div>
                  <span className="font-mono text-white/45 tabular-nums">
                    {demoRev} checkpoints
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Filterable Capabilities Grid */}
          <div id="capabilities" className="space-y-8 pt-4">
            <div className="mx-auto max-w-xl text-center space-y-4">
              <h2 className="font-editorial text-4xl sm:text-5xl tracking-[-0.02em] text-white">
                Platform capabilities
              </h2>

              <SearchBar
                surface="dark"
                value={capabilitySearch}
                onChange={setCapabilitySearch}
                placeholder="Search capabilities"
                className="mx-auto max-w-md"
              />

              <div className="flex justify-center overflow-x-auto">
                <SegmentedControl
                  surface="dark"
                  size="md"
                  value={capabilityCategory}
                  onChange={setCapabilityCategory}
                  options={[
                    { value: "all", label: "All", count: 6 },
                    { value: "state", label: "State", count: 2 },
                    { value: "sync", label: "Sync", count: 2 },
                    { value: "recovery", label: "Recovery", count: 2 },
                  ]}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCapabilities.map((cap) => (
                <CapabilityCard key={cap.title} cap={cap} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom CTA over Luminous 4-Point Grainy Star */}
      <section className="relative min-h-[76vh] sm:min-h-[84vh] flex items-center justify-center overflow-hidden bg-black py-28 sm:py-36">
        <GrainyShimmerShape variant="star" palette="cyan" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black to-transparent"
        />
        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center space-y-7">
          <h2 className="font-reference-serif text-4xl sm:text-7xl lg:text-[80px] font-normal leading-[0.94] tracking-[-0.035em] text-white">
            Explore how workspaces
            <br />
            sync today
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/register"
              className={cn(
                "z-10 inline-flex h-10 items-center justify-center whitespace-nowrap shrink-0 rounded-full px-4 sm:px-5 text-xs sm:text-sm font-medium",
                DARK_SHIMMER_PILL_SURFACE
              )}
            >
              <MetallicShimmerLayers compact />
              Launch your studio
            </Link>
            <Link
              href="/login"
              className={cn(
                "z-10 inline-flex h-10 items-center justify-center whitespace-nowrap shrink-0 rounded-full px-4 sm:px-5 text-xs sm:text-sm font-medium text-white/85",
                DARK_SHIMMER_PILL_SURFACE
              )}
            >
              <MetallicShimmerLayers compact />
              Sign in
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
