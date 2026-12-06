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
        <h1 className="text-[28px] leading-[1.15] font-medium tracking-[-0.02em] text-[#ededed]">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-[#a1a1a6] max-w-2xl">{description}</p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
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
        "rounded-xl border border-white/[0.08] bg-[#19191b] p-5 sm:p-6",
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
    <div className="rounded-xl border border-white/[0.08] bg-[#19191b] p-5 flex flex-col justify-between gap-3">
      <span className="text-[13px] font-normal text-[#a1a1a6]">{label}</span>
      <span className="text-[28px] leading-none font-medium tabular-nums text-[#ededed]">
        {value}
      </span>
      <span className="text-xs text-[#85858b]">{meta}</span>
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
            : "bg-[#85858b]";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-xs text-[#a1a1a6]",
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
    <div className="rounded-lg border border-dashed border-white/[0.08] bg-[#141415] px-6 py-10 text-center space-y-2">
      <p className="text-sm font-medium text-[#ededed]">{title}</p>
      <p className="text-xs text-[#85858b] max-w-md mx-auto">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
