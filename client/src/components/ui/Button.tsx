"use client";

import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { DARK_SHIMMER_PILL_SURFACE, MetallicShimmerLayers } from "./MetallicShimmer";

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
  pill?: boolean;
  isLoading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-[#0a0a0a] text-white hover:bg-[#1f1f1f] active:scale-[0.98]",
  secondary:
    "bg-[#2563eb] text-white hover:bg-[#1d4ed8] active:scale-[0.98]",
  outline:
    "border border-[#e4e4e4] bg-white text-[#0a0a0a] hover:bg-[#f5f5f7] hover:border-[#c9c9ce] active:scale-[0.98]",
  ghost:
    "bg-transparent text-[#5c5c5c] hover:bg-[#f5f5f7] hover:text-[#0a0a0a]",
  "dark-primary":
    "bg-white text-[#0a0a0a] hover:bg-[#ededed] border border-transparent active:scale-[0.98]",
  "dark-secondary": DARK_SHIMMER_PILL_SURFACE,
  "dark-danger":
    "border border-[#e5484d]/30 bg-[#e5484d]/10 text-[#ff6b70] hover:bg-[#e5484d]/20 active:scale-[0.98]",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-8 px-2.5 sm:px-3.5 text-[11px] sm:text-xs",
  md: "h-9 px-3.5 sm:px-4 text-xs sm:text-sm",
  lg: "h-10 sm:h-11 px-4 sm:px-6 text-xs sm:text-sm",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      pill = true,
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
          "inline-flex items-center justify-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 font-medium transition-[background-color,border-color,color,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2e8eff] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer",
          pill ? "rounded-full" : "rounded-xl",
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {variant === "dark-secondary" && <MetallicShimmerLayers compact />}
        {isLoading && (
          <Loader2
            className="h-4 w-4 animate-spin"
            strokeWidth={1.5}
            aria-hidden="true"
          />
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
