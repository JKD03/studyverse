"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "./primitives";
import { squish } from "./squish";

/**
 * Route tabs with a glass drop that springs to the active tab. When the tabs live in a layout (e.g. a
 * topic's Read / Practice / Test), the pill travels between them as you navigate.
 */
export function LinkTabs({ tabs, active, label = "Sections", className = "mb-6" }: { tabs: { href: string; label: string; count?: number }[]; active: string; label?: string; className?: string }) {
  const list = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  const drop = useRef<HTMLSpanElement>(null);
  const moved = useRef(false);

  useLayoutEffect(() => {
    const el = list.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!el) return;
    setPill({ x: el.offsetLeft, w: el.offsetWidth });
    el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: moved.current ? "smooth" : "auto" });
    if (moved.current) squish(drop.current);
    moved.current = true;
  }, [active]);

  return (
    <nav aria-label={label} className={cn("-mx-4 overflow-x-auto px-4 pb-3 pt-1 [scrollbar-width:none]", className)}>
      <div ref={list} className="well relative inline-flex min-w-max gap-0.5 rounded-full p-[3px]">
        {pill && (
          <span aria-hidden className="absolute inset-y-[3px] left-0 transition-[transform,width] duration-(--spring-dur) ease-spring"
            style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}>
            <span ref={drop} className="drop block size-full rounded-full" />
          </span>
        )}
        {tabs.map((t) => {
          const isActive = t.href === active;
          return (
            <Link key={t.href} href={t.href} aria-current={isActive ? "page" : undefined}
              className={cn("relative z-10 shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-(--dur-fast) pointer-coarse:py-2.5",
                isActive ? cn("text-ink", !pill && "drop") : "text-muted hover:text-ink")}>
              {t.label}{t.count !== undefined && <span className="ml-1.5 tabular-nums opacity-60">{t.count}</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
