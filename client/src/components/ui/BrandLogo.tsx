import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  variant?: "light" | "dark";
  className?: string;
  showTagline?: boolean;
}

export function BrandLogo({
  href = "/",
  variant = "light",
  className,
  showTagline = false,
}: BrandLogoProps) {
  const isDark = variant === "dark";

  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg",
        className
      )}
    >
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm shadow-blue-600/25">
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="text-white"
        >
          <path
            d="M4 7.5A2.5 2.5 0 0 1 6.5 5h6A2.5 2.5 0 0 1 15 7.5v1"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M20 16.5A2.5 2.5 0 0 1 17.5 19h-6A2.5 2.5 0 0 1 9 16.5v-1"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect
            x="6.5"
            y="9"
            width="11"
            height="6"
            rx="2"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-base font-semibold tracking-tight",
            isDark ? "text-white" : "text-slate-950"
          )}
        >
          StateSync <span className="text-blue-500">Studio</span>
        </span>
        {showTagline && (
          <span
            className={cn(
              "mt-1 text-[11px] font-medium",
              isDark ? "text-slate-400" : "text-slate-500"
            )}
          >
            Cross-Device Workspace
          </span>
        )}
      </span>
    </Link>
  );
}
