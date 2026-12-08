import React from "react";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-white/[0.08]">
      <div className="space-y-1">
        <h1 className="font-reference-serif text-3xl sm:text-[34px] leading-[1.08] font-normal tracking-[-0.025em] text-white">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-white/60 max-w-2xl">{description}</p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0 max-w-full">
          {actions}
        </div>
      )}
    </div>
  );
}

export function SurfaceCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-white/[0.1] bg-[#080a0f]/80 backdrop-blur-xl p-5 sm:p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]",
        className
      )}
    >
      {children}
    </section>
  );
}

export function StatCard({
  label,
  value,
  meta,
}: {
  label: string;
  value: string | number;
  meta: string;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.1] bg-[#080a0f]/80 backdrop-blur-xl p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex flex-col justify-between gap-3">
      <span className="text-[11px] font-medium uppercase tracking-[0.06em] text-white/45">
        {label}
      </span>
      <span className="font-reference-serif text-[34px] leading-none font-normal tabular-nums text-white">
        {value}
      </span>
      <span className="text-xs text-white/55">{meta}</span>
    </div>
  );
}

export function StatusDot({
  tone,
  label,
  mono = false,
}: {
  tone: "positive" | "warning" | "negative" | "accent" | "neutral";
  label: string;
  mono?: boolean;
}) {
  const dotClass =
    tone === "positive"
      ? "bg-[#4cc38a]"
      : tone === "warning"
        ? "bg-[#e5a93c]"
        : tone === "negative"
          ? "bg-[#e5484d]"
          : tone === "accent"
            ? "bg-[#3b82f6]"
            : "bg-[#6e6e73]";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-xs text-[#a8a8a8]",
        mono && "font-mono"
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", dotClass)} />
      <span>{label}</span>
    </span>
  );
}

export function EmptyPanel({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-white/[0.12] bg-white/[0.02] px-6 py-10 text-center space-y-2">
      <p className="text-sm font-medium text-white">{title}</p>
      <p className="text-xs text-white/55 max-w-md mx-auto">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
