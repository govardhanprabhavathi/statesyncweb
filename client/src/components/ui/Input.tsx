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
      surface = "light",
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
            isDark ? "text-[#a1a1a6]" : "text-[#111827]"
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
              "h-10 w-full rounded-lg border px-3 text-sm transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]",
              isDark
                ? "border-white/[0.08] bg-[#232325] text-[#ededed] placeholder:text-[#85858b]"
                : "border-[#111827]/15 bg-white text-[#111827] placeholder:text-[#6b7487]",
              error ? "border-[#e5484d]" : "",
              allowPasswordToggle && type === "password" ? "pr-10" : "",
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
                "absolute inset-y-0 right-0 flex items-center px-3 focus:outline-none cursor-pointer",
                isDark
                  ? "text-[#85858b] hover:text-[#ededed]"
                  : "text-[#6b7487] hover:text-[#111827]"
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
          <p id={`${inputId}-error`} className="text-xs font-normal text-[#dc2626]">
            {error}
          </p>
        ) : hint ? (
          <p
            id={`${inputId}-hint`}
            className={cn(
              "text-xs",
              isDark ? "text-[#85858b]" : "text-[#6b7487]"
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
