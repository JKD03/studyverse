"use client";

import { useEffect } from "react";
import { prefersReducedMotion } from "@/lib/motion";

const LIT = ".glass, .glass-strong, .glass-chip, .glass-thick, .sheet, .tile";
const PRESSABLE = "button, a.tile, a.glass-chip, a.accent-fill, a.drop, label.tile, [role='menuitem']";
const MAX_TILT = 5; // degrees

/**
 * Makes the glass respond to the pointer everywhere, with one set of document listeners instead of
 * handlers on every surface: a pool of light follows the cursor across the surface under it,
 * [data-tilt] surfaces lean towards it, and presses send a ripple out from where they landed.
 * It only writes CSS variables; the look lives in globals.css. Mounted once, in the root layout.
 */
export function LiveSurfaces() {
  useEffect(() => {
    let lit: HTMLElement[] = [];
    let tilted: HTMLElement | null = null;
    let frame = 0;
    let last: PointerEvent | null = null;

    const settle = () => {
      tilted?.style.removeProperty("--rx");
      tilted?.style.removeProperty("--ry");
      tilted = null;
    };
    const update = () => {
      frame = 0;
      const target = last?.target;
      if (!last || !(target instanceof Element)) return;
      const { clientX, clientY } = last;

      // The surface under the pointer and the ones it sits on.
      const next: HTMLElement[] = [];
      for (let el = target.closest<HTMLElement>(LIT); el && next.length < 3; el = el.parentElement?.closest<HTMLElement>(LIT) ?? null) next.push(el);
      for (const el of lit) if (!next.includes(el)) el.style.removeProperty("--glow");
      const boxes = next.map((el) => el.getBoundingClientRect());
      next.forEach((el, i) => {
        el.style.setProperty("--mx", `${Math.round(clientX - boxes[i].left)}px`);
        el.style.setProperty("--my", `${Math.round(clientY - boxes[i].top)}px`);
        el.style.setProperty("--glow", "1");
      });
      lit = next;

      const tilt = target.closest<HTMLElement>("[data-tilt]");
      if (tilt !== tilted) settle();
      if (tilt && !prefersReducedMotion()) {
        const b = tilt.getBoundingClientRect();
        tilt.style.setProperty("--ry", `${(((clientX - b.left) / b.width - 0.5) * 2 * MAX_TILT).toFixed(2)}deg`);
        tilt.style.setProperty("--rx", `${(((clientY - b.top) / b.height - 0.5) * -2 * MAX_TILT).toFixed(2)}deg`);
        tilted = tilt;
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      last = e;
      frame ||= requestAnimationFrame(update);
    };
    const onLeave = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      last = null;
      for (const el of lit) el.style.removeProperty("--glow");
      lit = [];
      settle();
    };
    // The ripple is a separate fixed layer clipped to the control, so React's DOM is never touched.
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || !(e.target instanceof Element) || prefersReducedMotion()) return;
      const el = e.target.closest<HTMLElement>(PRESSABLE);
      if (!el || el.matches(":disabled, [aria-disabled='true']")) return;
      const b = el.getBoundingClientRect();
      if (b.width > 640) return; // full-bleed hit areas (the study room) aren't controls
      const clip = document.createElement("span");
      clip.className = "ripple";
      clip.ariaHidden = "true";
      clip.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px;border-radius:${getComputedStyle(el).borderRadius}`;
      const wave = document.createElement("i");
      const size = 2 * Math.hypot(Math.max(e.clientX - b.left, b.right - e.clientX), Math.max(e.clientY - b.top, b.bottom - e.clientY));
      wave.style.cssText = `left:${e.clientX - b.left}px;top:${e.clientY - b.top}px;width:${size}px;height:${size}px`;
      clip.append(wave);
      document.body.append(clip);
      setTimeout(() => clip.remove(), 620);
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    document.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      onLeave();
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("pointerdown", onDown);
    };
  }, []);
  return null;
}
