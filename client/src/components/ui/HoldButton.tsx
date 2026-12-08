"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface HoldButtonProps {
  label: string;
  holdingLabel?: string;
  durationMs?: number;
  onConfirm: () => void;
  variant?: "danger" | "neutral";
  surface?: "light" | "dark";
  className?: string;
}

interface WavePalette {
  backTop: string;
  backBottom: string;
  frontTop: string;
  frontBottom: string;
  crest: string;
}

const WAVE_PALETTES: Record<"neutral" | "danger", WavePalette> = {
  neutral: {
    backTop: "rgba(24, 98, 235, 0.72)",
    backBottom: "rgba(7, 36, 122, 0.88)",
    frontTop: "rgba(68, 162, 255, 0.86)",
    frontBottom: "rgba(18, 88, 224, 0.92)",
    crest: "rgba(218, 238, 255, 0.48)",
  },
  danger: {
    backTop: "rgba(229, 72, 77, 0.68)",
    backBottom: "rgba(115, 18, 30, 0.86)",
    frontTop: "rgba(255, 118, 108, 0.82)",
    frontBottom: "rgba(192, 42, 52, 0.90)",
    crest: "rgba(255, 228, 225, 0.45)",
  },
};

/**
 * Traces a smooth horizontal rolling wave path across the pill width.
 */
function traceHorizontalWave(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  baseY: number,
  time: number,
  amp: number,
  freq: number,
  speed: number,
  phase: number,
  strokeOnly = false
): void {
  const step = 3;
  ctx.beginPath();
  for (let x = 0; x <= width + step; x += step) {
    const cx = Math.min(width, x);
    const y =
      baseY +
      Math.sin(cx * freq - time * speed + phase) * amp +
      Math.cos(cx * freq * 0.55 + time * speed * 0.72 - phase) * (amp * 0.35);
    if (x === 0) {
      ctx.moveTo(cx, y);
    } else {
      ctx.lineTo(cx, y);
    }
  }
  if (!strokeOnly) {
    ctx.lineTo(width, height + 4);
    ctx.lineTo(0, height + 4);
    ctx.closePath();
  }
}

export function HoldButton({
  label,
  holdingLabel = "Hold to confirm",
  durationMs = 850,
  onConfirm,
  variant = "danger",
  surface = "dark",
  className,
}: HoldButtonProps) {
  const [holding, setHolding] = useState(false);
  const [hovered, setHovered] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const holdingRef = useRef(false);
  const hoveredRef = useRef(false);
  const progressRef = useRef(0);
  const holdStartRef = useRef(0);
  const animStartRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const confirmedRef = useRef(false);

  const isDark = surface === "dark";
  const palette = WAVE_PALETTES[variant];

  const drawWaves = (now: number) => {
    const canvas = canvasRef.current;
    const btn = buttonRef.current;
    if (!canvas || !btn) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = btn.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, width, height);

    const p = progressRef.current;
    const peek = hoveredRef.current && !holdingRef.current ? 0.26 : 0;
    const effective = Math.max(p, peek);

    if (effective <= 0.002) {
      ctx.restore();
      return;
    }

    const time = (now - animStartRef.current) * 0.001;
    const baseY = height * (1 - effective) + (effective >= 0.98 ? -4 : 0);
    const amp = holdingRef.current ? 3.8 : 2.4;

    // Layer 1: Rear rolling blue wave
    traceHorizontalWave(ctx, width, height, baseY - 1.5, time, amp, 0.055, 3.2, 0);
    const backGrad = ctx.createLinearGradient(0, Math.max(0, baseY - 8), 0, height);
    backGrad.addColorStop(0, palette.backTop);
    backGrad.addColorStop(1, palette.backBottom);
    ctx.fillStyle = backGrad;
    ctx.fill();

    // Layer 2: Primary foreground bright blue wave
    traceHorizontalWave(ctx, width, height, baseY, time, amp * 0.9, 0.07, 4.1, 2.2);
    const frontGrad = ctx.createLinearGradient(0, Math.max(0, baseY - 6), 0, height);
    frontGrad.addColorStop(0, palette.frontTop);
    frontGrad.addColorStop(1, palette.frontBottom);
    ctx.fillStyle = frontGrad;
    ctx.fill();

    // Soft glossy highlight along the foreground wave surface
    traceHorizontalWave(
      ctx,
      width,
      height,
      baseY,
      time,
      amp * 0.9,
      0.07,
      4.1,
      2.2,
      true
    );
    ctx.strokeStyle = palette.crest;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.restore();
  };

  const ensureLoop = () => {
    if (rafRef.current !== null) return;
    if (!animStartRef.current) {
      animStartRef.current = performance.now();
    }

    const tick = (now: number) => {
      if (holdingRef.current) {
        const elapsed = now - holdStartRef.current;
        const pct = Math.min(1, elapsed / durationMs);
        progressRef.current = pct;

        if (pct >= 1 && !confirmedRef.current) {
          confirmedRef.current = true;
          holdingRef.current = false;
          setHolding(false);
          progressRef.current = 0;
          drawWaves(now);
          onConfirm();
        }
      } else if (progressRef.current > 0) {
        progressRef.current = Math.max(0, progressRef.current - 0.08);
      }

      drawWaves(now);

      if (holdingRef.current || hoveredRef.current || progressRef.current > 0.002) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const beginHold = () => {
    confirmedRef.current = false;
    holdingRef.current = true;
    setHolding(true);
    holdStartRef.current = performance.now();
    ensureLoop();
  };

  const cancelHold = () => {
    holdingRef.current = false;
    setHolding(false);
    ensureLoop();
  };

  const handleMouseEnter = () => {
    hoveredRef.current = true;
    setHovered(true);
    ensureLoop();
  };

  const handleMouseLeave = () => {
    hoveredRef.current = false;
    setHovered(false);
    cancelHold();
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      onMouseEnter={handleMouseEnter}
      onMouseDown={beginHold}
      onMouseUp={cancelHold}
      onMouseLeave={handleMouseLeave}
      onTouchStart={beginHold}
      onTouchEnd={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !holding) {
          e.preventDefault();
          beginHold();
        }
      }}
      onKeyUp={cancelHold}
      className={cn(
        "relative overflow-hidden inline-flex h-8 items-center justify-center whitespace-nowrap shrink-0 rounded-full border px-3 sm:px-3.5 text-[11px] sm:text-xs font-medium transition-colors duration-150 select-none cursor-pointer",
        variant === "danger"
          ? isDark
            ? "border-[#e5484d]/30 bg-[#161616] text-[#e5484d] hover:border-[#e5484d]/60"
            : "border-[#dc2626]/25 bg-white text-[#dc2626] hover:border-[#dc2626]/50"
          : isDark
            ? "border-white/20 bg-[#0d1118]/90 text-white hover:border-white/35"
            : "border-[#e4e4e4] bg-white text-[#0a0a0a] hover:border-[#c9c9ce]",
        hovered && variant === "neutral" && "shadow-[0_0_16px_rgba(37,130,255,0.22)]",
        className
      )}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />
      <span className="relative z-10 drop-shadow-[0_1px_4px_rgba(0,0,0,0.75)]">
        {holding ? holdingLabel : label}
      </span>
    </button>
  );
}
