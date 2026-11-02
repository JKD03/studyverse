"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { cn } from "./primitives";

/**
 * Route tabs with a pill that springs to the active tab. When the tabs live in a layout (e.g. a
 * topic's Read / Practice / Test), the pill travels between them as you navigate.
 */
export function LinkTabs({ tabs, active, label = "Sections" }: { tabs: { href: string; label: string; count?: number }[]; active: string; label?: string }) {
  const list = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);
  const moved = useRef(false);

  useLayoutEffect(() => {
    const el = list.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!el) return;
    setPill({ x: el.offsetLeft, w: el.offsetWidth });
    el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: moved.current ? "smooth" : "auto" });
    moved.current = true;
  }, [active]);

  return (
    <nav aria-label={label} className="-mx-1 mb-6 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
      <div ref={list} className="glass-chip relative inline-flex min-w-max gap-0.5 rounded-full p-1">
        {pill && (
          <span aria-hidden className="absolute inset-y-1 left-0 rounded-full bg-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.14)] transition-[transform,width] duration-(--spring-dur) ease-spring dark:bg-white"
            style={{ width: pill.w, transform: `translateX(${pill.x}px)` }} />
        )}
        {tabs.map((t) => {
          const isActive = t.href === active;
          return (
            <Link key={t.href} href={t.href} aria-current={isActive ? "page" : undefined}
              className={cn("relative z-10 shrink-0 rounded-full px-4 py-1.5 text-sm font-bold transition-colors duration-(--dur-fast) pointer-coarse:py-2.5",
                isActive ? (pill ? "text-bg" : "bg-ink text-bg") : "text-ink-soft hover:text-ink")}>
              {t.label}{t.count !== undefined && <span className="ml-1.5 tabular-nums opacity-60">{t.count}</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
