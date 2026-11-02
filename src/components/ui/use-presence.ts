"use client";

import { useEffect, useLayoutEffect, useState, type RefObject } from "react";

/**
 * Keeps a surface mounted long enough to play its exit animation. Render while `mounted`, and put
 * `data-state={state}` on the element with one of the `.presence*` classes from globals.css.
 */
export function usePresence(open: boolean, exitMs = 160) {
  const [mounted, setMounted] = useState(open);
  // Adjusting state during render when the prop changes (React's documented pattern), so the
  // surface appears in the same commit that opened it.
  if (open && !mounted) setMounted(true);
  useEffect(() => {
    if (open || !mounted) return;
    const t = setTimeout(() => setMounted(false), exitMs);
    return () => clearTimeout(t);
  }, [open, mounted, exitMs]);
  return { mounted: mounted || open, state: open ? ("open" as const) : ("closed" as const) };
}

export type Side = "top" | "bottom";
export type Align = "start" | "center" | "end";
export interface Anchored { top: number; left: number; side: Side; origin: string; maxHeight: number }

const GAP = 8;
const MARGIN = 8;

/**
 * Positions a fixed floating element next to its anchor: prefers `side`, flips when there isn't
 * room, shifts to stay inside the viewport, and reports a transform origin pointing at the anchor
 * so the surface grows out of the thing that opened it.
 */
export function computeAnchored(anchor: DOMRect, floating: { width: number; height: number }, side: Side, align: Align, vw: number, vh: number): Anchored {
  const above = anchor.top - GAP - MARGIN;
  const below = vh - anchor.bottom - GAP - MARGIN;
  let s: Side = side;
  if (s === "top" && floating.height > above && below > above) s = "bottom";
  else if (s === "bottom" && floating.height > below && above > below) s = "top";
  const room = s === "top" ? above : below;
  const height = Math.min(floating.height, room);
  const top = s === "top" ? anchor.top - GAP - height : anchor.bottom + GAP;

  let left = align === "start" ? anchor.left : align === "end" ? anchor.right - floating.width : anchor.left + anchor.width / 2 - floating.width / 2;
  left = Math.max(MARGIN, Math.min(left, vw - floating.width - MARGIN));
  const ox = Math.max(0, Math.min(floating.width, anchor.left + anchor.width / 2 - left));
  return { top, left, side: s, origin: `${Math.round(ox)}px ${s === "top" ? "100%" : "0"}`, maxHeight: Math.max(120, room) };
}

/** Recomputes the anchored position while open, following scroll and resize. */
export function useAnchoredPosition(open: boolean, anchor: RefObject<HTMLElement | null>, floating: RefObject<HTMLElement | null>, side: Side, align: Align) {
  const [pos, setPos] = useState<Anchored | null>(null);
  useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const a = anchor.current, f = floating.current;
      if (!a || !f) return;
      setPos(computeAnchored(a.getBoundingClientRect(), { width: f.offsetWidth, height: f.scrollHeight }, side, align, window.innerWidth, window.innerHeight));
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => { window.removeEventListener("resize", update); window.removeEventListener("scroll", update, true); };
  }, [open, anchor, floating, side, align]);
  return pos;
}
