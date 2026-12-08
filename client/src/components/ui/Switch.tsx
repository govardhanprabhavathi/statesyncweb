"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  surface?: "light" | "dark";
  className?: string;
}

export function Switch({
  checked,
  onChange,
  label,
  surface = "dark",
  className,
}: SwitchProps) {
  const isDark = surface === "dark";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "inline-flex items-center justify-between gap-3 cursor-pointer focus:outline-none",
        className
      )}
    >
      {label && (
        <span
          className={cn(
            "text-xs font-medium",
            isDark ? "text-[#a8a8a8]" : "text-[#0a0a0a]"
          )}
        >
          {label}
        </span>
      )}
      <span
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-150",
          checked
            ? isDark
              ? "border-white bg-white"
              : "border-[#0a0a0a] bg-[#0a0a0a]"
            : isDark
              ? "border-[#2a2a2a] bg-[#1f1f1f]"
              : "border-[#e4e4e4] bg-[#e4e4e4]"
        )}
      >
        <span
          className={cn(
            "inline-block h-4 w-4 rounded-full transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]",
            checked
              ? isDark
                ? "translate-x-[22px] bg-[#0a0a0a]"
                : "translate-x-[22px] bg-white"
              : isDark
                ? "translate-x-[3px] bg-[#8e8e93]"
                : "translate-x-[3px] bg-white shadow-xs"
          )}
        />
      </span>
    </button>
  );
}
