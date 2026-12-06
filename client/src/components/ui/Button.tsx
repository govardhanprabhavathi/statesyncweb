"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "dark-primary"
  | "dark-secondary"
  | "dark-danger";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#111827] text-white hover:bg-[#1f2937] active:scale-[0.98]",
  secondary:
    "bg-[#2563eb] text-white hover:bg-[#1d4ed8] active:scale-[0.98]",
  outline:
    "border border-[#111827]/15 bg-white text-[#111827] hover:bg-[#eceff4]",
  ghost:
    "bg-transparent text-[#4b5565] hover:bg-[#eceff4] hover:text-[#111827]",
  "dark-primary":
    "bg-[#ededed] text-[#141415] hover:bg-white active:scale-[0.98]",
  "dark-secondary":
    "border border-white/[0.08] bg-[#232325] text-[#ededed] hover:bg-[#2c2c30] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]",
  "dark-danger":
    "border border-[#e5484d]/30 bg-[#e5484d]/10 text-[#e5484d] hover:bg-[#e5484d]/20",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs rounded-lg",
  md: "h-9 px-4 text-sm rounded-lg",
  lg: "h-11 px-5 text-sm rounded-[10px]",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading = false,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(
          "inline-flex items-center justify-center gap-2 font-medium transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {isLoading && (
          <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.5} aria-hidden="true" />
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
