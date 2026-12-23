"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";

/** Counts every number in a short text ("73%", "3h 30m", "1,240") up from zero the first time it is seen. */
export function CountUp({ text, duration = 900 }: { text: string; duration?: number }) {
  const el = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = el.current;
    if (!node || prefersReducedMotion()) return;
    let raf = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - k, 4);
        node.textContent = k < 1
          ? text.replace(/\d[\d,]*/g, (n) => {
            const v = Math.round(Number(n.replace(/,/g, "")) * eased);
            return n.includes(",") ? v.toLocaleString("en-US") : String(v);
          })
          : text;
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(node);
    return () => { io.disconnect(); cancelAnimationFrame(raf); node.textContent = text; };
  }, [text, duration]);
  // Screen readers get the real value, never the count.
  return <><span ref={el} aria-hidden>{text}</span><span className="sr-only">{text}</span></>;
}
