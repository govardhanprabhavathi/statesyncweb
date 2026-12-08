"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

export type GrainyShapeVariant =
  | "hero-arcs"
  | "sweep-left"
  | "sweep-right"
  | "sweep-wave"
  | "orb"
  | "funnel"
  | "star"
  | "rising-waves";

export type GrainyShapePalette =
  | "cyan"
  | "amber"
  | "cobalt-rose"
  | "mint"
  | "silver"
  | "violet-cyan"
  | "magenta";

export interface GrainyBlobsOptions {
  variant?: GrainyShapeVariant;
  palette?: GrainyShapePalette;
  interactive?: boolean;
}

interface GrainyShimmerShapeProps extends GrainyBlobsOptions {
  className?: string;
}

const VARIANT_INDEX: Record<GrainyShapeVariant, number> = {
  "hero-arcs": 0,
  "sweep-left": 1,
  "sweep-right": 2,
  "sweep-wave": 3,
  orb: 4,
  funnel: 5,
  star: 6,
  "rising-waves": 7,
};

interface PaletteColors {
  deep: [number, number, number];
  mid: [number, number, number];
  bright: [number, number, number];
  core: [number, number, number];
  cssFallback: string;
}

const PALETTES: Record<GrainyShapePalette, PaletteColors> = {
  cyan: {
    deep: [0.04, 0.03, 0.24],
    mid: [0.02, 0.34, 0.96],
    bright: [0.0, 0.86, 1.0],
    core: [0.85, 0.98, 1.0],
    cssFallback:
      "radial-gradient(circle at 68% 50%, rgba(0,229,255,0.22), rgba(0,85,255,0.14) 36%, transparent 72%)",
  },
  amber: {
    deep: [0.28, 0.04, 0.01],
    mid: [0.88, 0.28, 0.02],
    bright: [1.0, 0.68, 0.24],
    core: [1.0, 0.93, 0.78],
    cssFallback:
      "radial-gradient(circle at 60% 34%, rgba(255,179,71,0.24), rgba(230,72,0,0.14) 40%, transparent 72%)",
  },
  "cobalt-rose": {
    deep: [0.07, 0.09, 0.38],
    mid: [0.24, 0.36, 0.98],
    bright: [0.86, 0.44, 0.62],
    core: [0.98, 0.82, 0.9],
    cssFallback:
      "radial-gradient(circle at 55% 34%, rgba(216,107,146,0.22), rgba(46,75,255,0.16) 42%, transparent 72%)",
  },
  mint: {
    deep: [0.02, 0.09, 0.28],
    mid: [0.0, 0.64, 0.54],
    bright: [0.44, 0.98, 0.86],
    core: [0.88, 1.0, 0.96],
    cssFallback:
      "radial-gradient(circle at 52% 35%, rgba(128,255,224,0.22), rgba(0,168,126,0.14) 42%, transparent 72%)",
  },
  silver: {
    deep: [0.08, 0.08, 0.1],
    mid: [0.34, 0.35, 0.39],
    bright: [0.68, 0.7, 0.76],
    core: [0.92, 0.94, 0.98],
    cssFallback:
      "radial-gradient(circle at 50% 50%, rgba(255,255,255,0.16), rgba(140,140,150,0.08) 42%, transparent 70%)",
  },
  "violet-cyan": {
    deep: [0.12, 0.04, 0.34],
    mid: [0.36, 0.22, 0.96],
    bright: [0.08, 0.84, 0.98],
    core: [0.86, 0.96, 1.0],
    cssFallback:
      "radial-gradient(circle at 20% 50%, rgba(91,59,255,0.2), transparent 52%), radial-gradient(circle at 80% 50%, rgba(0,229,255,0.2), transparent 52%)",
  },
  magenta: {
    deep: [0.2, 0.0, 0.24],
    mid: [0.78, 0.02, 0.38],
    bright: [0.96, 0.18, 0.78],
    core: [1.0, 0.82, 0.95],
    cssFallback:
      "radial-gradient(circle at 64% 34%, rgba(230,0,184,0.22), rgba(201,0,74,0.14) 42%, transparent 72%)",
  },
};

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
  uniform float uTime;
  uniform float uVariant;
  uniform vec2 uPointer;
  uniform float uHover;
  uniform vec3 uDeep;
  uniform vec3 uMid;
  uniform vec3 uBright;
  uniform vec3 uCore;

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
      mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  vec2 rot2d(vec2 p, float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, -s, s, c) * p;
  }

  float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }

  void main() {
    float aspect = uResolution.x / max(1.0, uResolution.y);
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
    vec2 cursorP = (uPointer - 0.5) * vec2(aspect, 1.0);
    vec2 ptrShift = cursorP * (0.08 + 0.07 * uHover);
    float t = uTime * 0.72;

    // Cursor proximity spotlight so hovering illuminates nearby stippled curvature
    float cursorDist = length(p - cursorP);
    float hoverSpot = exp(-cursorDist * cursorDist * 3.4) * uHover;

    float baseMask = 0.0;
    float sheen = 0.0;

    if (uVariant < 0.5) {
      // 0: Hero sweeping intersecting curved torus arcs
      vec2 p1 = p - vec2(aspect * 0.16, -0.02) - ptrShift * 0.55;
      float ring1 = exp(-pow(abs(length(p1) - 0.36) * 4.7, 1.85));
      float ang1 = atan(p1.y, p1.x);
      float orbit1 = pow(0.5 + 0.5 * cos(ang1 - t * 0.85), 2.1);

      vec2 p2 = p - vec2(aspect * 0.44, 0.10) - ptrShift * 0.85;
      float ring2 = exp(-pow(abs(length(p2 * vec2(0.92, 0.68)) - 0.40) * 5.0, 1.8));
      float ang2 = atan(p2.y, p2.x);
      float orbit2 = pow(0.5 + 0.5 * cos(ang2 + t * 0.72), 2.1);

      float leftMask = smoothstep(-aspect * 0.28, aspect * 0.08, p.x);
      float halo = exp(-pow(length((p - vec2(aspect * 0.25, 0.0)) * vec2(0.85, 1.05)) * 2.1, 2.0)) * 0.28;

      baseMask = max(max(ring1, ring2), halo) * leftMask;
      float hoverCrest = hoverSpot * 0.95;
      sheen = (max(ring1 * (0.28 + 0.85 * orbit1), ring2 * (0.28 + 0.85 * orbit2)) + baseMask * hoverCrest) * leftMask;
    } else if (uVariant < 1.5) {
      // 1: Sweeping curved lobe (continuous diagonal traveling highlight + hover beam)
      vec2 q = rot2d(p - vec2(0.06, 0.14) - ptrShift * 0.5, -0.45 + sin(t * 0.45) * 0.07);
      float band = exp(-pow(abs(length(q * vec2(0.72, 1.28)) - 0.36) * 5.2, 1.8));
      float wave = pow(0.5 + 0.5 * cos(q.x * 3.6 - t * 1.45), 2.2);
      float botFade = smoothstep(-0.52, 0.15, p.y);
      baseMask = band * botFade;
      sheen = baseMask * (0.24 + 0.88 * wave + hoverSpot * 0.95);
    } else if (uVariant < 2.5) {
      // 2: Diagonal intersecting ring curve
      vec2 q = rot2d(p - vec2(-0.08, 0.18) - ptrShift * 0.5, 0.55 + cos(t * 0.42) * 0.07);
      float band = exp(-pow(abs(length(q * vec2(0.88, 0.95)) - 0.40) * 4.9, 1.75));
      float wave = pow(0.5 + 0.5 * sin(q.y * 4.0 + q.x * 2.2 + t * 1.35), 2.2);
      float botFade = smoothstep(-0.52, 0.15, p.y);
      baseMask = band * botFade;
      sheen = baseMask * (0.24 + 0.88 * wave + hoverSpot * 0.95);
    } else if (uVariant < 3.5) {
      // 3: Silky S-wave curved ribbon
      vec2 q = p - vec2(0.0, 0.14) - ptrShift * 0.5;
      float curve = sin(q.x * 3.2 + t * 0.85) * 0.14;
      float d1 = abs(q.y - curve);
      float d2 = abs(q.y + curve * 0.7 - 0.12);
      float rib = max(exp(-pow(d1 * 6.4, 1.8)), exp(-pow(d2 * 7.0, 1.8)) * 0.82);
      float wave = pow(0.5 + 0.5 * cos(q.x * 3.1 - t * 1.5), 2.0);
      float botFade = smoothstep(-0.52, 0.12, p.y);
      baseMask = rib * botFade;
      sheen = baseMask * (0.26 + 0.85 * wave + hoverSpot * 0.95);
    } else if (uVariant < 4.5) {
      // 4: Centered monochrome luminous grainy orb with orbiting specular sheen + hover attraction
      vec2 q = (p - ptrShift * 0.45) * vec2(0.86, 1.08);
      float r = length(q);
      float ang = atan(q.y, q.x);
      float orbit = 0.72 + 0.28 * cos(ang - t * 0.95);
      float pulse = 0.84 + 0.16 * cos(r * 7.0 - t * 1.45);
      baseMask = exp(-pow(r * 2.35, 1.9));
      sheen = baseMask * orbit * pulse * (1.0 + hoverSpot * 0.65);
    } else if (uVariant < 5.5) {
      // 5: Opposing mirrored hyperbolic curved funnels
      vec2 q = p - ptrShift * 0.4;
      float funnelCurve = 0.16 / (abs(q.x) + 0.24) - 0.16;
      float d = abs(abs(q.y) - funnelCurve);
      float sides = smoothstep(0.10, aspect * 0.42, abs(q.x));
      float glow = exp(-pow(d * 5.1, 1.75)) * sides;
      float wave = pow(0.5 + 0.5 * cos(abs(q.x) * 4.2 - t * 1.45), 1.9);
      baseMask = glow;
      sheen = glow * (0.28 + 0.86 * wave + hoverSpot * 0.9);
    } else if (uVariant < 6.5) {
      // 6: Sleek, thinner smooth-shouldered 4-point star matching Framer reference proportions
      vec2 q = p;
      float dH = length(vec2(q.x * 1.32, q.y * 5.60));
      float dV = length(vec2(q.x * 5.75, q.y * 1.62));
      float starDist = smin(dH, dV, 0.34);

      baseMask = pow(clamp(1.0 - smoothstep(0.48, 1.04, starDist), 0.0, 1.0), 1.25);

      // Organic drifting light clouds + gentle orbital sheen illuminating changing star lobes
      float driftA = noise(q * 1.85 + vec2(t * 0.36, -t * 0.28));
      float driftB = noise(q * 3.10 - vec2(t * 0.46, t * 0.24));
      float armAngle = atan(q.y, q.x);
      float orbitSweep = 0.5 + 0.5 * cos(armAngle - t * 0.65);
      float aurora = clamp(driftA * 0.55 + driftB * 0.45, 0.0, 1.0);
      float flowWave = smoothstep(0.28, 0.90, aurora * 0.68 + orbitSweep * 0.44);

      // Smooth hover attraction illuminating the hovered lobe cleanly without flattening grain
      float cursorAngle = atan(cursorP.y, cursorP.x);
      float hoverArm = pow(0.5 + 0.5 * cos(armAngle - cursorAngle), 2.8) * uHover;
      float rawDrive = 0.10 + 0.54 * flowWave + (hoverSpot * 0.32 + hoverArm * 0.30);
      float softDrive = 0.84 * (1.0 - exp(-rawDrive * 1.25));

      sheen = baseMask * softDrive;
    } else {
      // 7: Heavy layered shiny grainy waves surging high from bottom edge of page
      float xWave = p.x - ptrShift.x * 0.55;
      float hoverLift = exp(-pow((p.x - cursorP.x) * 2.1, 2.0)) * 0.11 * uHover;

      // Towering rear swell (reaches ~75-85% up page height)
      float w1 = 0.60 + hoverLift * 0.9
        + 0.16 * sin(xWave * 1.9 + t * 0.72)
        + 0.09 * cos(xWave * 3.8 - t * 1.08)
        + 0.08 * (noise(vec2(xWave * 1.7, t * 0.42)) - 0.5);
      float body1 = 1.0 - smoothstep(w1 - 0.36, w1 + 0.045, vUv.y);
      float crest1 = exp(-pow(abs(vUv.y - w1) * 7.2, 1.75));

      // Heavy mid wave surge
      float w2 = 0.44 + hoverLift * 1.05
        + 0.17 * sin(xWave * 2.6 - t * 0.92 + 1.35)
        + 0.08 * sin(xWave * 5.2 + t * 1.32)
        + 0.07 * (noise(vec2(xWave * 2.5 + 4.2, t * 0.52)) - 0.5);
      float body2 = 1.0 - smoothstep(w2 - 0.30, w2 + 0.04, vUv.y);
      float crest2 = exp(-pow(abs(vUv.y - w2) * 8.2, 1.75));

      // Bright foreground lower swell
      float w3 = 0.28 + hoverLift * 0.8
        + 0.14 * cos(xWave * 3.2 + t * 1.12)
        + 0.06 * sin(xWave * 6.4 - t * 1.55);
      float body3 = 1.0 - smoothstep(w3 - 0.22, w3 + 0.035, vUv.y);
      float crest3 = exp(-pow(abs(vUv.y - w3) * 9.0, 1.75));

      float travel = 0.5 + 0.5 * cos(xWave * 2.2 - t * 1.15);
      float travel2 = 0.5 + 0.5 * sin(xWave * 2.9 + t * 0.95);
      baseMask = clamp(max(body1, max(body2, body3)), 0.0, 1.0);

      float crestGlow = max(
        crest1 * (0.35 + 0.65 * travel),
        max(crest2 * (0.38 + 0.72 * travel2), crest3 * (0.42 + 0.68 * travel))
      );
      float swellBody = max(body1 * 0.28, max(body2 * 0.44, body3 * 0.56));
      float rawWave = swellBody * (0.58 + 0.42 * travel) + crestGlow * 0.88 + baseMask * hoverSpot * 0.52;
      sheen = clamp(0.92 * (1.0 - exp(-rawWave * 1.28)), 0.0, 1.0);
    }

    baseMask = clamp(baseMask, 0.0, 1.0);
    float energy = clamp(max(baseMask * 0.13, sheen), 0.0, 1.0);

    // Continuous living stipple twinkle + smooth metallic shimmer
    float stipple = hash12(floor(gl_FragCoord.xy));
    float slowField = noise(p * 4.2 + vec2(t * 0.55, -t * 0.42));
    float sparklePhase = 0.5 + 0.5 * sin(uTime * 2.8 + slowField * 6.2831 + stipple * 6.2831);

    float shimmerLift = (sparklePhase - 0.46) * (0.14 + 0.08 * uHover) * smoothstep(0.10, 0.78, energy);
    float boosted = clamp(energy + shimmerLift, 0.0, 1.0);
    float dither = smoothstep(stipple - 0.16, stipple + 0.16, boosted * 1.08);
    float coreSmooth = smoothstep(0.72, 0.99, boosted);
    float isStar = step(5.5, uVariant) * (1.0 - step(6.5, uVariant));
    float isWaves = step(6.5, uVariant);
    float smoothWeight = isStar > 0.5 ? 0.05 : (isWaves > 0.5 ? 0.24 : 0.65);
    float lum = clamp(mix(dither * boosted * 1.15, boosted, smoothWeight * coreSmooth), 0.0, 1.0);
    float gradVal = isStar > 0.5 ? clamp(boosted * 0.88 + (lum - 0.5) * 0.16, 0.0, 1.0) : lum;

    vec3 col = mix(uDeep, uMid, smoothstep(0.06, 0.46, gradVal));
    col = mix(col, uBright, smoothstep(0.46, 0.84, gradVal));
    vec3 targetCore = isStar > 0.5 ? vec3(0.28, 0.86, 1.00) : uCore;
    col = mix(col, targetCore, smoothstep(0.84, 0.99, clamp(gradVal * 0.78 + sheen * 0.22, 0.0, 1.0)));

    float alpha = clamp(smoothstep(0.02, 0.34, lum) * 0.96, 0.0, 1.0);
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

/**
 * Mounts the WebGL stippled-grain shader onto a container/canvas pair and
 * returns a cleanup callback. Shared by GrainyShimmerShape, GrainyBlobs, and
 * the <grainy-blobs> custom element.
 */
export function mountGrainyBlobs(
  container: HTMLElement,
  canvas: HTMLCanvasElement,
  {
    variant = "hero-arcs",
    palette = "cyan",
    interactive = true,
  }: GrainyBlobsOptions = {}
): () => void {
  const variantNum = VARIANT_INDEX[variant] ?? 0;
  const colors = PALETTES[palette] ?? PALETTES.cyan;
  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  let rafId: number | null = null;
  let isVisible = true;
  const startTime = performance.now();

  // Smoothly damped cursor state for silky hover response
  let targetPtrX = 0.5;
  let targetPtrY = 0.5;
  let curPtrX = 0.5;
  let curPtrY = 0.5;
  let targetHover = 0;
  let curHover = 0;

  const applyFallback = () => {
    container.style.background = colors.cssFallback;
  };

  const clearFallback = () => {
    container.style.background = "";
  };

  const gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: false,
    premultipliedAlpha: true,
  });
  if (!gl) {
    applyFallback();
    return () => {};
  }

  interface GlResources {
    program: WebGLProgram;
    buffer: WebGLBuffer;
    vs: WebGLShader;
    fs: WebGLShader;
    uResolution: WebGLUniformLocation | null;
    uTime: WebGLUniformLocation | null;
    uVariant: WebGLUniformLocation | null;
    uPointer: WebGLUniformLocation | null;
    uHover: WebGLUniformLocation | null;
    uDeep: WebGLUniformLocation | null;
    uMid: WebGLUniformLocation | null;
    uBright: WebGLUniformLocation | null;
    uCore: WebGLUniformLocation | null;
  }

  let resources: GlResources | null = null;

  const initGlResources = (): GlResources | null => {
    if (gl.isContextLost()) return null;
    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vs || !fs) return null;

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return null;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return null;
    }

    const buffer = gl.createBuffer();
    if (!buffer) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return null;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPosition = gl.getAttribLocation(program, "aPosition");
    gl.enableVertexAttribArray(aPosition);
    gl.vertexAttribPointer(aPosition, 2, gl.FLOAT, false, 0, 0);

    clearFallback();
    return {
      program,
      buffer,
      vs,
      fs,
      uResolution: gl.getUniformLocation(program, "uResolution"),
      uTime: gl.getUniformLocation(program, "uTime"),
      uVariant: gl.getUniformLocation(program, "uVariant"),
      uPointer: gl.getUniformLocation(program, "uPointer"),
      uHover: gl.getUniformLocation(program, "uHover"),
      uDeep: gl.getUniformLocation(program, "uDeep"),
      uMid: gl.getUniformLocation(program, "uMid"),
      uBright: gl.getUniformLocation(program, "uBright"),
      uCore: gl.getUniformLocation(program, "uCore"),
    };
  };

  const disposeGlResources = () => {
    if (!resources) return;
    if (!gl.isContextLost()) {
      gl.deleteBuffer(resources.buffer);
      gl.deleteProgram(resources.program);
      gl.deleteShader(resources.vs);
      gl.deleteShader(resources.fs);
    }
    resources = null;
  };

  resources = initGlResources();
  if (!resources) {
    applyFallback();
  }

  const syncSize = (): boolean => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    return true;
  };

  const drawFrame = (now: number) => {
    if (gl.isContextLost() || !resources || canvas.width <= 0 || canvas.height <= 0) {
      return;
    }

    curPtrX += (targetPtrX - curPtrX) * 0.085;
    curPtrY += (targetPtrY - curPtrY) * 0.085;
    curHover += (targetHover - curHover) * 0.085;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(resources.program);
    gl.uniform2f(resources.uResolution, canvas.width, canvas.height);
    gl.uniform1f(resources.uTime, reducedMotion ? 1.8 : (now - startTime) * 0.001);
    gl.uniform1f(resources.uVariant, variantNum);
    gl.uniform2f(resources.uPointer, curPtrX, curPtrY);
    gl.uniform1f(resources.uHover, curHover);
    gl.uniform3fv(resources.uDeep, colors.deep);
    gl.uniform3fv(resources.uMid, colors.mid);
    gl.uniform3fv(resources.uBright, colors.bright);
    gl.uniform3fv(resources.uCore, colors.core);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const tick = (now: number) => {
    drawFrame(now);
    if (isVisible && !reducedMotion && resources && !gl.isContextLost()) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  };

  const startLoop = () => {
    if (rafId === null && isVisible && !reducedMotion && resources && !gl.isContextLost()) {
      rafId = requestAnimationFrame(tick);
    }
  };

  if (syncSize()) {
    drawFrame(performance.now());
  }
  startLoop();

  const resizeObserver = new ResizeObserver(() => {
    if (syncSize()) {
      drawFrame(performance.now());
    }
  });
  resizeObserver.observe(canvas);

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      isVisible = entries[0]?.isIntersecting ?? true;
      if (isVisible) {
        if (syncSize()) drawFrame(performance.now());
        startLoop();
      } else if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    },
    { rootMargin: "200px 0px", threshold: 0.01 }
  );
  intersectionObserver.observe(container);

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    resources = null;
    applyFallback();
  };
  const handleContextRestored = () => {
    resources = initGlResources();
    if (resources) {
      if (syncSize()) drawFrame(performance.now());
      startLoop();
    } else {
      applyFallback();
    }
  };
  canvas.addEventListener("webglcontextlost", handleContextLost);
  canvas.addEventListener("webglcontextrestored", handleContextRestored);

  const parent = container.parentElement;
  const handlePointerMove = (e: PointerEvent) => {
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    targetPtrX = (e.clientX - rect.left) / rect.width;
    targetPtrY = 1 - (e.clientY - rect.top) / rect.height;
    targetHover = 1;
  };
  const handlePointerEnter = () => {
    targetHover = 1;
  };
  const handlePointerLeave = () => {
    targetHover = 0;
    targetPtrX = 0.5;
    targetPtrY = 0.5;
  };

  if (interactive && parent && !reducedMotion) {
    parent.addEventListener("pointermove", handlePointerMove, {
      passive: true,
    });
    parent.addEventListener("pointerenter", handlePointerEnter, {
      passive: true,
    });
    parent.addEventListener("pointerleave", handlePointerLeave);
  }

  return () => {
    if (rafId !== null) cancelAnimationFrame(rafId);
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    canvas.removeEventListener("webglcontextlost", handleContextLost);
    canvas.removeEventListener("webglcontextrestored", handleContextRestored);
    if (interactive && parent && !reducedMotion) {
      parent.removeEventListener("pointermove", handlePointerMove);
      parent.removeEventListener("pointerenter", handlePointerEnter);
      parent.removeEventListener("pointerleave", handlePointerLeave);
    }
    disposeGlResources();
  };
}

/**
 * WebGL stippled-grain iridescent shader shape matching the shimmering
 * background geometry of Framer's State of Sites '26 aesthetic.
 */
export function GrainyShimmerShape({
  variant = "hero-arcs",
  palette = "cyan",
  interactive = true,
  className,
}: GrainyShimmerShapeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    return mountGrainyBlobs(container, canvas, {
      variant,
      palette,
      interactive,
    });
  }, [variant, palette, interactive]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden",
        className
      )}
    >
      <canvas ref={canvasRef} className="h-full w-full block" />
    </div>
  );
}
