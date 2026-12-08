"use client";

import React from "react";
import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  count?: number;
  icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

interface SegmentedControlProps<T extends string> {
  options: Array<SegmentedOption<T>>;
  value: T;
  onChange: (value: T) => void;
  surface?: "light" | "dark";
  size?: "sm" | "md";
  className?: string;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  surface = "dark",
  size = "sm",
  className,
}: SegmentedControlProps<T>) {
  const isDark = surface === "dark";

  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex max-w-full overflow-x-auto no-scrollbar items-center rounded-full border p-1 gap-0.5",
        isDark
          ? "border-[#2a2a2a] bg-[#0a0a0a]"
          : "border-[#e4e4e4] bg-[#f5f5f7]",
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        const Icon = opt.icon;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex items-center justify-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 rounded-full font-medium transition-[background-color,color,box-shadow] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer",
              size === "sm"
                ? "h-7 px-2.5 sm:px-3 text-[11px] sm:text-xs"
                : "h-8 px-2.5 sm:px-3.5 text-[11px] sm:text-xs",
              active
                ? isDark
                  ? "bg-white text-[#0a0a0a] shadow-xs"
                  : "bg-[#0a0a0a] text-white shadow-xs"
                : isDark
                  ? "text-[#8e8e93] hover:text-white"
                  : "text-[#5c5c5c] hover:text-[#0a0a0a]"
            )}
          >
            {Icon && <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />}
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span
                className={cn(
                  "font-mono text-[11px] tabular-nums",
                  active
                    ? isDark
                      ? "text-[#5c5c5c]"
                      : "text-white/70"
                    : isDark
                      ? "text-[#6e6e73]"
                      : "text-[#86868b]"
                )}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
