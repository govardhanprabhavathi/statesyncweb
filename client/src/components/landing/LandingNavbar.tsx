"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import {
  DARK_SHIMMER_PILL_SURFACE,
  MetallicShimmerLayers,
} from "@/components/ui/MetallicShimmer";
import { Skeleton } from "@/components/ui/Skeleton";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Guarantees", href: "#findings" },
  { label: "Pipeline", href: "#telemetry" },
  { label: "Capabilities", href: "#capabilities" },
];

export function LandingNavbar() {
  const { isAuthenticated, isLoading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-black/65 backdrop-blur-xl">
      <div className="mx-auto grid h-16 max-w-7xl grid-cols-2 md:grid-cols-3 items-center px-4 sm:px-6 lg:px-8">
        <div className="flex items-center">
          <BrandLogo href="/" variant="dark" />
        </div>

        <nav
          className="hidden md:flex items-center justify-center gap-7"
          aria-label="Primary"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-normal text-white/60 transition-colors duration-150 hover:text-white"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center justify-end gap-4">
          {isLoading ? (
            <div className="flex items-center gap-3">
              <Skeleton className="h-4 w-12 rounded-full" />
              <Skeleton className="h-9 w-24 rounded-full" />
            </div>
          ) : isAuthenticated ? (
            <Link
              href="/dashboard"
              className={cn(
                "inline-flex h-9 items-center whitespace-nowrap shrink-0 rounded-full px-3.5 sm:px-4 text-[11px] sm:text-xs font-medium",
                DARK_SHIMMER_PILL_SURFACE
              )}
            >
              <MetallicShimmerLayers compact />
              Open workspace
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="whitespace-nowrap text-sm font-normal text-white/60 transition-colors duration-150 hover:text-white"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className={cn(
                  "inline-flex h-9 items-center whitespace-nowrap shrink-0 rounded-full px-3.5 sm:px-4 text-[11px] sm:text-xs font-medium",
                  DARK_SHIMMER_PILL_SURFACE
                )}
              >
                <MetallicShimmerLayers compact />
                Get started
              </Link>
            </>
          )}
        </div>

        <div className="flex md:hidden justify-end">
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label="Toggle navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-white cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" strokeWidth={1.5} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-white/[0.08] bg-black/95 backdrop-blur-xl px-6 py-4 space-y-3">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2 text-sm text-white/65 hover:bg-white/[0.06] hover:text-white"
              >
                {item.label}
              </a>
            ))}
          </div>
          <div className="border-t border-white/[0.08] pt-3 flex flex-col gap-2">
            {isLoading ? (
              <>
                <Skeleton className="h-10 w-full rounded-full" />
                <Skeleton className="h-10 w-full rounded-full" />
              </>
            ) : isAuthenticated ? (
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 items-center justify-center whitespace-nowrap shrink-0 rounded-full bg-white px-4 text-xs sm:text-sm font-medium text-black"
              >
                Open workspace
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "inline-flex h-10 items-center justify-center whitespace-nowrap shrink-0 rounded-full px-4 text-xs sm:text-sm font-medium",
                    DARK_SHIMMER_PILL_SURFACE
                  )}
                >
                  <MetallicShimmerLayers compact />
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-10 items-center justify-center whitespace-nowrap shrink-0 rounded-full bg-white px-4 text-xs sm:text-sm font-medium text-black"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
