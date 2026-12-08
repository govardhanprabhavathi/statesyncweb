"use client";

import React from "react";
import {
  GrainyShimmerShape,
  mountGrainyBlobs,
  type GrainyBlobsOptions,
  type GrainyShapePalette,
  type GrainyShapeVariant,
} from "./GrainyShimmerShape";

export type { GrainyBlobsOptions, GrainyShapePalette, GrainyShapeVariant };

export interface GrainyBlobsProps extends GrainyBlobsOptions {
  className?: string;
}

/**
 * Reusable Grainy Blobs background element.
 * Drop inside any `relative overflow-hidden` container: `<GrainyBlobs />`.
 */
export function GrainyBlobs({
  variant = "hero-arcs",
  palette = "cyan",
  interactive = true,
  className,
}: GrainyBlobsProps) {
  return (
    <GrainyShimmerShape
      variant={variant}
      palette={palette}
      interactive={interactive}
      className={className}
    />
  );
}

/**
 * Registers `<grainy-blobs>` as a standard Custom HTML Element so it can be
 * rendered anywhere in HTML or any framework with `<grainy-blobs></grainy-blobs>`.
 */
export function registerGrainyBlobsElement(tagName = "grainy-blobs"): void {
  if (typeof window === "undefined" || !("customElements" in window)) return;
  if (customElements.get(tagName)) return;

  class GrainyBlobsElement extends HTMLElement {
    static get observedAttributes() {
      return ["variant", "palette", "interactive"];
    }

    private cleanup: (() => void) | null = null;
    private wrapper: HTMLDivElement | null = null;
    private canvas: HTMLCanvasElement | null = null;

    connectedCallback() {
      if (!this.wrapper) {
        this.setAttribute("aria-hidden", "true");
        this.style.position = "absolute";
        this.style.inset = "0";
        this.style.pointerEvents = "none";
        this.style.overflow = "hidden";
        this.style.display = "block";

        const wrapper = document.createElement("div");
        wrapper.style.width = "100%";
        wrapper.style.height = "100%";
        wrapper.style.position = "relative";

        const canvas = document.createElement("canvas");
        canvas.style.width = "100%";
        canvas.style.height = "100%";
        canvas.style.display = "block";

        wrapper.appendChild(canvas);
        this.appendChild(wrapper);
        this.wrapper = wrapper;
        this.canvas = canvas;
      }
      this.mountShader();
    }

    attributeChangedCallback() {
      if (this.isConnected) {
        this.mountShader();
      }
    }

    disconnectedCallback() {
      this.cleanup?.();
      this.cleanup = null;
    }

    private mountShader() {
      if (!this.wrapper || !this.canvas) return;
      this.cleanup?.();
      const variant = (this.getAttribute("variant") ||
        "hero-arcs") as GrainyShapeVariant;
      const palette = (this.getAttribute("palette") ||
        "cyan") as GrainyShapePalette;
      const interactive = this.getAttribute("interactive") !== "false";

      this.cleanup = mountGrainyBlobs(this.wrapper, this.canvas, {
        variant,
        palette,
        interactive,
      });
    }
  }

  customElements.define(tagName, GrainyBlobsElement);
}
