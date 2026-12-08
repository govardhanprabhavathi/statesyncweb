"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface FireButtonProps {
  href?: string;
  onClick?: () => void;
  children: React.ReactNode;
  surface?: "light" | "dark";
  className?: string;
  type?: "button" | "submit";
}

const VERTEX_SHADER_SRC = `
  attribute vec2 aPosition;
  varying vec2 vUv;
  void main() {
    vUv = aPosition * 0.5 + 0.5;
    gl_Position = vec4(aPosition, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER_SRC = `
  precision highp float;

  varying vec2 vUv;
  uniform vec2 uResolution;
  uniform vec2 uPillSize;
  uniform vec2 uPillCenter;
  uniform float uTime;
  uniform float uIntensity;
  uniform float uIsDark;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float val = 0.0;
    float amp = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      val += amp * noise(p);
      p = rot * p * 2.03 + vec2(11.3, 7.1);
      amp *= 0.5;
    }
    return val;
  }

  float sdPill(vec2 p, vec2 size) {
    float r = size.y * 0.5;
    vec2 halfExtents = vec2(max(0.0, size.x * 0.5 - r), 0.0);
    vec2 q = abs(p) - halfExtents;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    if (uIntensity <= 0.005) {
      gl_FragColor = vec4(0.0);
      return;
    }

    vec2 px = vUv * uResolution;
    vec2 p = px - uPillCenter;
    float d = sdPill(p, uPillSize);

    // Three scales of vertically stretched upward-advected turbulent noise
    float n1 = fbm(vec2(p.x * 0.082, p.y * 0.028 - uTime * 2.6));
    float n2 = fbm(vec2(p.x * 0.165 + (n1 - 0.5) * 1.4, p.y * 0.068 - uTime * 4.1));
    float n3 = fbm(vec2(p.x * 0.32 - (n2 - 0.5) * 1.0, p.y * 0.14 - uTime * 5.6));
    float turb = n1 * 0.50 + n2 * 0.34 + n3 * 0.16;

    // Concentrate flame tongues on the top edge and upper shoulders, minimal glow beneath
    float topMask = smoothstep(-uPillSize.y * 0.12, uPillSize.y * 0.44, p.y);
    float shoulderTaper = 1.0 - smoothstep(uPillSize.x * 0.38, uPillSize.x * 0.54, abs(p.x)) * 0.55;
    float baseReach = mix(1.5, 48.0, topMask * shoulderTaper);
    float reach = baseReach * (0.38 + 1.05 * turb) * uIntensity;

    // Organic wavy edge licking mostly along the top rim
    float rimJitter = (turb - 0.45) * mix(1.5, 7.0, topMask) * uIntensity;
    float dFlame = d - rimJitter;

    // Mask out deep interior so button text stays 100% sharp
    float outerMask = 1.0 - smoothstep(-0.8, max(1.5, reach), dFlame);
    float innerCutout = smoothstep(-2.8, -0.3, dFlame);
    float flame = outerMask * innerCutout;

    // Fine rising ember tips strictly above the top edge
    float emberField = smoothstep(0.68, 0.94, n3) *
      smoothstep(baseReach * 1.32 * uIntensity, 2.0, d) *
      step(0.0, d) *
      smoothstep(0.0, uPillSize.y * 0.45, p.y) *
      uIntensity;

    float heat = clamp(flame * (0.72 + 0.55 * n2) + emberField * 0.85, 0.0, 1.0);

    // Thermal color gradient: deep red -> vivid orange -> gold -> white-hot core
    vec3 cCrimson = vec3(0.76, 0.09, 0.02);
    vec3 cOrange  = vec3(0.99, 0.37, 0.04);
    vec3 cGold    = vec3(1.00, 0.77, 0.16);
    vec3 cCore    = vec3(1.00, 0.97, 0.86);

    vec3 col = mix(cCrimson, cOrange, smoothstep(0.06, 0.42, heat));
    col = mix(col, cGold, smoothstep(0.42, 0.74, heat));
    col = mix(col, cCore, smoothstep(0.74, 0.96, heat));

    // Slightly punchier contrast on light surface so outer wisps read sharply
    float alphaBase = smoothstep(0.04, 0.36, heat);
    float alpha = clamp(alphaBase * (uIsDark > 0.5 ? 0.98 : 0.94) * uIntensity, 0.0, 1.0);

    gl_FragColor = vec4(col * alpha, alpha);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function FireButton({
  href,
  onClick,
  children,
  surface = "light",
  className,
  type = "button",
}: FireButtonProps) {
  const wrapperRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const hoveredRef = useRef(false);
  const intensityRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const runningRef = useRef(false);
  const cleanupGlRef = useRef<(() => void) | null>(null);

  const isDark = surface === "dark";

  const stopAndResetLoop = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    runningRef.current = false;
    hoveredRef.current = false;
    intensityRef.current = 0;
    cleanupGlRef.current?.();
    cleanupGlRef.current = null;
  };

  const startLoop = () => {
    if (runningRef.current) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = wrapper.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const btnW = Math.max(120, Math.round(rect.width));
    const btnH = Math.max(40, Math.round(rect.height));

    const padX = 28;
    const padTop = 62;
    const padBottom = 10;
    const width = btnW + padX * 2;
    const height = btnH + padTop + padBottom;

    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
    });

    if (!gl || gl.isContextLost()) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPosition = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

    const uResolution = gl.getUniformLocation(program, "uResolution");
    const uPillSize = gl.getUniformLocation(program, "uPillSize");
    const uPillCenter = gl.getUniformLocation(program, "uPillCenter");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uIntensity = gl.getUniformLocation(program, "uIntensity");
    const uIsDark = gl.getUniformLocation(program, "uIsDark");

    let cleaned = false;
    const cleanupGl = () => {
      if (cleaned) return;
      cleaned = true;
      if (!gl.isContextLost()) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.deleteBuffer(buffer);
        gl.deleteProgram(program);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
      }
    };
    cleanupGlRef.current = cleanupGl;

    runningRef.current = true;
    const startTime = performance.now();

    const tick = (now: number) => {
      if (!runningRef.current || gl.isContextLost()) {
        cleanupGl();
        runningRef.current = false;
        rafRef.current = null;
        return;
      }

      const target = hoveredRef.current ? 1 : 0;
      intensityRef.current += (target - intensityRef.current) * 0.14;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      gl.useProgram(program);
      gl.uniform2f(uResolution, width, height);
      gl.uniform2f(uPillSize, btnW, btnH);
      // In WebGL vUv, y=0 is bottom; pill bottom sits padBottom from bottom
      gl.uniform2f(uPillCenter, width * 0.5, padBottom + btnH * 0.5);
      gl.uniform1f(uTime, (now - startTime) * 0.001);
      gl.uniform1f(uIntensity, intensityRef.current);
      gl.uniform1f(uIsDark, isDark ? 1.0 : 0.0);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (!hoveredRef.current && intensityRef.current < 0.01) {
        cleanupGl();
        cleanupGlRef.current = null;
        runningRef.current = false;
        rafRef.current = null;
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  useEffect(() => {
    hoveredRef.current = false;
    intensityRef.current = 0;

    return () => {
      stopAndResetLoop();
    };
  }, []);

  const activate = () => {
    hoveredRef.current = true;
    startLoop();
  };

  const deactivate = () => {
    hoveredRef.current = false;
  };

  const handleNavigateOrClick = () => {
    stopAndResetLoop();
    onClick?.();
  };

  const sharedClasses = cn(
    "relative z-10 inline-flex h-10 sm:h-11 items-center justify-center whitespace-nowrap shrink-0 rounded-full px-5 sm:px-6 text-xs sm:text-sm font-medium transition-[background-color,color,box-shadow,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.98]",
    isDark
      ? "bg-white text-[#0a0a0a] hover:bg-[#fff7ed] hover:shadow-[0_0_26px_rgba(255,115,24,0.55)] focus-visible:shadow-[0_0_26px_rgba(255,115,24,0.55)]"
      : "bg-[#0a0a0a] text-white hover:bg-[#171717] hover:shadow-[0_0_24px_rgba(234,88,12,0.42)] focus-visible:shadow-[0_0_24px_rgba(234,88,12,0.42)]",
    className
  );

  const canvasNode = (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 bottom-[-10px] -translate-x-1/2 z-20"
    />
  );

  const handlers = {
    onMouseEnter: activate,
    onMouseLeave: deactivate,
    onFocus: activate,
    onBlur: deactivate,
  };

  if (href) {
    return (
      <span
        ref={wrapperRef}
        className="relative inline-flex items-center justify-center"
      >
        <Link
          href={href}
          onClick={handleNavigateOrClick}
          className={sharedClasses}
          {...handlers}
        >
          {children}
        </Link>
        {canvasNode}
      </span>
    );
  }

  return (
    <span
      ref={wrapperRef}
      className="relative inline-flex items-center justify-center"
    >
      <button
        type={type}
        onClick={handleNavigateOrClick}
        className={cn(sharedClasses, "cursor-pointer")}
        {...handlers}
      >
        {children}
      </button>
      {canvasNode}
    </span>
  );
}
