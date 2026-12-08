"use client";

import React, { useEffect, useRef } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  surface?: "light" | "dark";
  enableSlashShortcut?: boolean;
  className?: string;
}

export function SearchBar({
  value,
  onChange,
  placeholder = "Search",
  surface = "dark",
  enableSlashShortcut = true,
  className,
}: SearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const isDark = surface === "dark";

  useEffect(() => {
    if (!enableSlashShortcut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enableSlashShortcut]);

  return (
    <div className={cn("relative flex items-center", className)}>
      <Search
        className={cn(
          "pointer-events-none absolute left-3.5 h-4 w-4",
          isDark ? "text-[#6e6e73]" : "text-[#86868b]"
        )}
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <input
        ref={inputRef}
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={cn(
          "h-10 w-full rounded-full border pl-10 pr-10 text-sm transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e8eff]",
          isDark
            ? "border-[#2a2a2a] bg-[#161616] text-white placeholder:text-[#6e6e73] focus:border-[#3b9eff]"
            : "border-[#e4e4e4] bg-white text-[#0a0a0a] placeholder:text-[#86868b] focus:border-[#0a0a0a]"
        )}
      />
      {enableSlashShortcut && !value && (
        <kbd
          className={cn(
            "pointer-events-none absolute right-3 flex h-5 w-5 items-center justify-center rounded-md border font-mono text-[11px]",
            isDark
              ? "border-[#2a2a2a] bg-[#1f1f1f] text-[#6e6e73]"
              : "border-[#e4e4e4] bg-[#f5f5f7] text-[#86868b]"
          )}
        >
          /
        </kbd>
      )}
    </div>
  );
}
