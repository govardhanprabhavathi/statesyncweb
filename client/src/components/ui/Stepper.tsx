"use client";

import React from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

interface StepperProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  formatValue?: (val: number) => string;
  surface?: "light" | "dark";
  className?: string;
}

export function Stepper({
  value,
  min = 0,
  max = 999,
  onChange,
  formatValue,
  surface = "dark",
  className,
}: StepperProps) {
  const isDark = surface === "dark";

  return (
    <div
      className={cn(
        "inline-flex h-9 max-w-full items-center rounded-full border px-1 gap-1",
        isDark
          ? "border-[#2a2a2a] bg-[#0a0a0a]"
          : "border-[#e4e4e4] bg-[#fafafb]",
        className
      )}
    >
      <button
        type="button"
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        aria-label="Decrease"
        className={cn(
          "flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-150 disabled:opacity-35 cursor-pointer",
          isDark
            ? "text-[#a8a8a8] hover:bg-[#1f1f1f] hover:text-white"
            : "text-[#5c5c5c] hover:bg-[#eceff4] hover:text-[#0a0a0a]"
        )}
      >
        <Minus className="h-3.5 w-3.5" strokeWidth={1.5} />
      </button>
      <span
        className={cn(
          "min-w-10 text-center whitespace-nowrap font-mono text-[11px] sm:text-xs font-medium tabular-nums px-1",
          isDark ? "text-white" : "text-[#0a0a0a]"
        )}
      >
        {formatValue ? formatValue(value) : value}
      </span>
      <button
        type="button"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        aria-label="Increase"
        className={cn(
          "flex h-7 w-7 items-center justify-center rounded-full transition-colors duration-150 disabled:opacity-35 cursor-pointer",
          isDark
            ? "text-[#a8a8a8] hover:bg-[#1f1f1f] hover:text-white"
            : "text-[#5c5c5c] hover:bg-[#eceff4] hover:text-[#0a0a0a]"
        )}
      >
        <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
      </button>
    </div>
  );
}
