"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  allowPasswordToggle?: boolean;
  surface?: "light" | "dark";
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      id,
      label,
      error,
      hint,
      type = "text",
      allowPasswordToggle = false,
      surface = "dark",
      className,
      ...props
    },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);
    const inputId = id ?? props.name ?? label.toLowerCase().replace(/\s+/g, "-");
    const effectiveType =
      allowPasswordToggle && type === "password"
        ? showPassword
          ? "text"
          : "password"
        : type;

    const isDark = surface === "dark";

    return (
      <div className="space-y-1.5">
        <label
          htmlFor={inputId}
          className={cn(
            "block text-[13px] font-medium",
            isDark ? "text-white/75" : "text-[#0a0a0a]"
          )}
        >
          {label}
        </label>
        <div className="relative">
          <input
            ref={ref}
            id={inputId}
            type={effectiveType}
            aria-invalid={Boolean(error)}
            aria-describedby={
              error
                ? `${inputId}-error`
                : hint
                  ? `${inputId}-hint`
                  : undefined
            }
            className={cn(
              "h-11 w-full rounded-xl border px-3.5 text-sm transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e8eff]",
              isDark
                ? "border-white/[0.12] bg-white/[0.04] text-white placeholder:text-white/35 focus:border-[#3b9eff] focus:bg-white/[0.07]"
                : "border-[#e4e4e4] bg-[#fafafb] text-[#0a0a0a] placeholder:text-[#86868b] focus:border-[#0a0a0a] focus:bg-white",
              error ? "border-[#e5484d]" : "",
              allowPasswordToggle && type === "password" ? "pr-11" : "",
              className
            )}
            {...props}
          />
          {allowPasswordToggle && type === "password" && (
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              className={cn(
                "absolute inset-y-0 right-0 flex items-center px-3.5 focus:outline-none cursor-pointer",
                isDark
                  ? "text-white/45 hover:text-white"
                  : "text-[#86868b] hover:text-[#0a0a0a]"
              )}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          )}
        </div>
        {error ? (
          <p id={`${inputId}-error`} className="text-xs text-[#ff6b70]">
            {error}
          </p>
        ) : hint ? (
          <p
            id={`${inputId}-hint`}
            className={cn(
              "text-xs",
              isDark ? "text-white/45" : "text-[#86868b]"
            )}
          >
            {hint}
          </p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = "Input";
