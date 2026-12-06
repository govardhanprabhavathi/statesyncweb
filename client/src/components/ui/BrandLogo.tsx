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
        "inline-flex items-center gap-2.5 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]",
        className
      )}
    >
      <span
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
          isDark
            ? "border-white/[0.08] bg-[#232325] text-[#ededed]"
            : "border-[#111827]/[0.09] bg-[#111827] text-white"
        )}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 7.5A2.5 2.5 0 0 1 6.5 5h6A2.5 2.5 0 0 1 15 7.5v1"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path
            d="M20 16.5A2.5 2.5 0 0 1 17.5 19h-6A2.5 2.5 0 0 1 9 16.5v-1"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <rect
            x="6.5"
            y="9"
            width="11"
            height="6"
            rx="2"
            stroke="currentColor"
            strokeWidth="1.75"
          />
        </svg>
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "text-[15px] font-medium tracking-[-0.01em]",
            isDark ? "text-[#ededed]" : "text-[#111827]"
          )}
        >
          StateSync Studio
        </span>
        {showTagline && (
          <span
            className={cn(
              "mt-1 text-xs font-normal",
              isDark ? "text-[#85858b]" : "text-[#6b7487]"
            )}
          >
            Workspace continuity
          </span>
        )}
      </span>
    </Link>
  );
}
