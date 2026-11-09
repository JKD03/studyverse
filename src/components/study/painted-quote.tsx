"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/components/ui/primitives";
import { MARK_COLORS, type MarkColor } from "@/lib/marks";

/**
 * A highlight shown again in the notebook, painted in the colour it was given in the notes with
 * the same CSS Custom Highlight API the reader uses (so it looks identical). Every quote on the
 * page registers its text ranges here; one Highlight per colour is rebuilt from all of them.
 */
const supportsPaint = () => typeof CSS !== "undefined" && "highlights" in CSS && typeof Highlight !== "undefined";
const registry = new Map<symbol, { color: MarkColor; ranges: Range[] }>();

function repaint() {
  if (!supportsPaint()) return;
  for (const c of MARK_COLORS) {
    const ranges = [...registry.values()].filter((e) => e.color === c).flatMap((e) => e.ranges);
    if (ranges.length) CSS.highlights.set(`sv-nb-${c}`, new Highlight(...ranges));
    else CSS.highlights.delete(`sv-nb-${c}`);
  }
}

/** One range per visible text node, skipping interface chrome such as code-tab labels. */
function textRanges(root: Element) {
  const out: Range[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode() as Text | null; n; n = walker.nextNode() as Text | null) {
    if (!n.data.trim() || n.parentElement?.closest("button, [role=tablist], [aria-hidden=true], [data-chrome]")) continue;
    const r = document.createRange();
    r.selectNodeContents(n);
    out.push(r);
  }
  return out;
}

export function PaintedQuote({ color, children, className }: { color: MarkColor; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (!supportsPaint()) return; // globals.css tints the whole quote instead
    const key = Symbol("quote");
    const update = () => { registry.set(key, { color, ranges: textRanges(root) }); repaint(); };
    update();
    // Code tabs swap text in and out.
    const mo = new MutationObserver(update);
    mo.observe(root, { childList: true, subtree: true, characterData: true });
    return () => { mo.disconnect(); registry.delete(key); repaint(); };
  }, [color]);
  return (
    <div ref={ref} data-highlight-color={color} className={cn("sv-quote", className)}>
      {children}
    </div>
  );
}
