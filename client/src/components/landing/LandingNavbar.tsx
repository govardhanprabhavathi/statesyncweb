"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useAuth } from "@/hooks/useAuth";

const NAV_LINKS = [
  { label: "Overview", href: "#overview" },
  { label: "Workflow", href: "#how-it-works" },
  { label: "Capabilities", href: "#capabilities" },
  { label: "Recovery", href: "#recovery-demo" },
];

export function LandingNavbar() {
  const { isAuthenticated, isLoading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#111827]/[0.08] bg-[#f5f7fa]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 lg:px-8">
        <BrandLogo href="/" variant="light" />

        <nav className="hidden md:flex items-center gap-8" aria-label="Primary">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-normal text-[#4b5565] transition-colors duration-150 hover:text-[#111827]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-5">
          {!isLoading && isAuthenticated ? (
            <Link
              href="/dashboard"
              className="inline-flex h-9 items-center rounded-lg bg-[#111827] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#1f2937]"
            >
              Open workspace
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-[#4b5565] transition-colors duration-150 hover:text-[#111827]"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center rounded-lg bg-[#111827] px-4 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#1f2937]"
              >
                Get started
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#111827]/12 bg-white text-[#111827] cursor-pointer"
        >
          {mobileOpen ? (
            <X className="h-4 w-4" strokeWidth={1.5} />
          ) : (
            <Menu className="h-4 w-4" strokeWidth={1.5} />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#111827]/[0.08] bg-white px-6 py-4 space-y-3">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm text-[#4b5565] hover:bg-[#eceff4] hover:text-[#111827]"
              >
                {item.label}
              </a>
            ))}
          </div>
          <div className="border-t border-[#111827]/[0.08] pt-3 flex flex-col gap-2">
            {!isLoading && isAuthenticated ? (
              <Link
                href="/dashboard"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-[#111827] px-4 text-sm font-medium text-white"
              >
                Open workspace
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-[#111827]/12 bg-white px-4 text-sm font-medium text-[#111827]"
                >
                  Sign in
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-[#111827] px-4 text-sm font-medium text-white"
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
