"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Counts from the previous value to the new one (e.g. XP after a verified award). Writes text
 * directly each frame; reduced motion jumps straight to the value.
 */
export function AnimatedNumber({ value, duration = 700, format = (n: number) => n.toLocaleString(), className }: {
  value: number; duration?: number; format?: (n: number) => string; className?: string;
}) {
  const el = useRef<HTMLSpanElement>(null);
  const [from] = useState(value);
  const last = useRef(from);
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const start = last.current;
    last.current = value;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduced";
    if (reduced || start === value) { node.textContent = format(value); return; }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / duration);
      const eased = 1 - Math.pow(1 - k, 3);
      node.textContent = format(Math.round(start + (value - start) * eased));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, format]);
  return <span ref={el} className={className} aria-live="polite">{format(from)}</span>;
}
