"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface DotNode {
  ox: number;
  oy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface MagneticDotGridProps {
  surface?: "light" | "dark";
  spacing?: number;
  magnetRadius?: number;
  magnetStrength?: number;
  className?: string;
}

export function MagneticDotGrid({
  surface = "light",
  spacing = 24,
  magnetRadius = 175,
  magnetStrength = 0.42,
  className,
}: MagneticDotGridProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const parent = canvas.parentElement;
    if (!parent) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let dots: DotNode[] = [];
    let pointerX = -9999;
    let pointerY = -9999;
    let pointerActive = false;
    let rafId: number | null = null;
    let isVisible = true;

    const buildGrid = () => {
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      const cols = Math.floor(width / spacing) + 1;
      const rows = Math.floor(height / spacing) + 1;
      const offsetX = (width - (cols - 1) * spacing) / 2;
      const offsetY = (height - (rows - 1) * spacing) / 2;

      dots = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const ox = offsetX + c * spacing;
          const oy = offsetY + r * spacing;
          dots.push({ ox, oy, x: ox, y: oy, vx: 0, vy: 0 });
        }
      }
    };

    const drawStatic = () => {
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = surface === "dark" ? "#36363a" : "#b0b0b8";
      for (const dot of dots) {
        ctx.beginPath();
        ctx.arc(dot.ox, dot.oy, 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const tick = () => {
      if (!isVisible) {
        rafId = null;
        return;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const spring = 0.085;
      const damping = 0.78;
      const rSq = magnetRadius * magnetRadius;
      let anyMoving = pointerActive;

      for (const dot of dots) {
        let targetX = dot.ox;
        let targetY = dot.oy;
        let proximity = 0;

        if (pointerActive) {
          const dx = pointerX - dot.ox;
          const dy = pointerY - dot.oy;
          const distSq = dx * dx + dy * dy;

          if (distSq < rSq && distSq > 0.001) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / magnetRadius;
            // Smooth cubic falloff pulls surrounding dots magnetically toward the pointer
            const pull = falloff * falloff * magnetStrength;
            targetX = dot.ox + dx * pull;
            targetY = dot.oy + dy * pull;
            proximity = falloff;
          }
        }

        dot.vx = (dot.vx + (targetX - dot.x) * spring) * damping;
        dot.vy = (dot.vy + (targetY - dot.y) * spring) * damping;
        dot.x += dot.vx;
        dot.y += dot.vy;

        if (
          Math.abs(dot.vx) > 0.01 ||
          Math.abs(dot.vy) > 0.01 ||
          Math.abs(dot.x - dot.ox) > 0.05 ||
          Math.abs(dot.y - dot.oy) > 0.05
        ) {
          anyMoving = true;
        }

        const radius = 0.7 + proximity * 0.3;
        if (surface === "dark") {
          const ch = Math.round(54 + proximity * (255 - 54));
          ctx.fillStyle = `rgb(${ch}, ${ch}, ${Math.min(255, ch + (1 - proximity) * 4)})`;
        } else {
          const r = Math.round(176 - proximity * (176 - 10));
          const b = Math.round(184 - proximity * (184 - 10));
          ctx.fillStyle = `rgb(${r}, ${r}, ${b})`;
        }

        ctx.beginPath();
        ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      if (anyMoving) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const ensureAnimating = () => {
      if (reducedMotion || !isVisible || rafId !== null) return;
      rafId = requestAnimationFrame(tick);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = parent.getBoundingClientRect();
      pointerX = e.clientX - rect.left;
      pointerY = e.clientY - rect.top;
      pointerActive =
        pointerX >= -magnetRadius &&
        pointerX <= rect.width + magnetRadius &&
        pointerY >= -magnetRadius &&
        pointerY <= rect.height + magnetRadius;
      ensureAnimating();
    };

    const handlePointerLeave = () => {
      pointerActive = false;
      ensureAnimating();
    };

    buildGrid();
    drawStatic();

    const resizeObserver = new ResizeObserver(() => {
      buildGrid();
      if (reducedMotion) {
        drawStatic();
      } else {
        ensureAnimating();
      }
    });
    resizeObserver.observe(parent);

    const intersectionObserver = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible && !reducedMotion) {
          ensureAnimating();
        }
      },
      { threshold: 0.01 }
    );
    intersectionObserver.observe(parent);

    if (!reducedMotion) {
      parent.addEventListener("pointermove", handlePointerMove, {
        passive: true,
      });
      parent.addEventListener("pointerleave", handlePointerLeave);
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      parent.removeEventListener("pointermove", handlePointerMove);
      parent.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [surface, spacing, magnetRadius, magnetStrength]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 z-0", className)}
    />
  );
}
