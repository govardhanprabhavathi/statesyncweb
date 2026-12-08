"use client";

import React, { useId } from "react";
import { cn } from "@/lib/utils";

interface MetallicShimmerLayersProps {
  subtle?: boolean;
  compact?: boolean;
}

export const DARK_SHIMMER_PILL_SURFACE =
  "group isolate relative overflow-hidden border border-white/15 bg-white/[0.06] text-white backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-[border-color,color,transform] duration-200 hover:border-white/30 hover:text-white active:scale-[0.98]";

/**
 * Uneven wavy obsidian-to-bright-blue metallic hover background + diagonal shimmer sweep.
 * Parent element should include `group isolate relative overflow-hidden`.
 */
export function MetallicShimmerLayers({
  subtle = false,
  compact = false,
}: MetallicShimmerLayersProps) {
  const uid = useId();
  const gradBack = `${uid}-wave-back`;
  const gradFront = `${uid}-wave-front`;

  return (
    <>
      {compact ? (
        /* Pure solid black hover surface for compact pill buttons (no blue gradient fill) */
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-[1] bg-black opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      ) : (
        <>
          {/* Light ambient electric-blue wave drift */}
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 -z-[1] card-wave-ambient transition-opacity duration-300",
              subtle
                ? "opacity-35 group-hover:opacity-0"
                : "opacity-55 group-hover:opacity-0"
            )}
          />

          {/* Obsidian upper body with uneven wavy bright metallic blue glow along the bottom */}
          <div
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 -z-[1] opacity-0 transition-opacity duration-300",
              subtle ? "group-hover:opacity-65" : "group-hover:opacity-100"
            )}
            style={{
              background:
                "linear-gradient(180deg, #050506 0%, #050608 46%, #071022 100%)",
            }}
          >
            <svg
              viewBox="0 0 400 260"
              preserveAspectRatio="none"
              className="h-full w-full block"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id={gradBack} x1="0" y1="0" x2="0.25" y2="1">
                  <stop offset="0%" stopColor="#0e3796" stopOpacity="0" />
                  <stop offset="42%" stopColor="#1650cc" stopOpacity="0.62" />
                  <stop offset="100%" stopColor="#2674ff" stopOpacity="0.88" />
                </linearGradient>
                <linearGradient id={gradFront} x1="0.8" y1="0" x2="0.1" y2="1">
                  <stop offset="0%" stopColor="#3b96ff" stopOpacity="0" />
                  <stop offset="48%" stopColor="#3586ff" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#70bfff" stopOpacity="0.94" />
                </linearGradient>
              </defs>

              {/* Rear uneven flowing sapphire wave */}
              <path
                d="M-20,148 C65,104 138,196 226,154 C302,118 354,108 420,146 L420,280 L-20,280 Z"
                fill={`url(#${gradBack})`}
                style={{ filter: "blur(20px)" }}
              />
              {/* Foreground brighter wavy azure crest curving asymmetrically */}
              <path
                d="M-20,202 C58,158 142,130 228,176 C306,218 360,144 420,168 L420,280 L-20,280 Z"
                fill={`url(#${gradFront})`}
                style={{ filter: "blur(16px)" }}
              />
            </svg>
          </div>
        </>
      )}

      {/* Clean brighter metallic electric-blue shimmer sweep on hover */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 -z-[1] -translate-x-[120%] group-hover:translate-x-[140%] transition-transform duration-900 ease-[cubic-bezier(0.22,1,0.36,1)]",
          subtle ? "opacity-60" : "opacity-100"
        )}
        style={{
          background:
            "linear-gradient(112deg, transparent 24%, rgba(45, 148, 255, 0.14) 40%, rgba(218, 238, 255, 0.30) 49%, rgba(56, 165, 255, 0.34) 53%, rgba(37, 130, 255, 0.12) 62%, transparent 78%)",
        }}
      />
    </>
  );
}
