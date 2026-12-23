"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LayoutGrid } from "lucide-react";
import { LiquidLens } from "@/components/ui/liquid-lens";
import { cn } from "@/components/ui/primitives";
import { squish } from "@/components/ui/squish";

export { NAV } from "./nav-items";
import { NAV } from "./nav-items";

const MOBILE = ["/dashboard", "/roadmap", "/problems", "/leaderboard"];

function isActive(path: string, href: string) {
  return path === href || (href !== "/dashboard" && path.startsWith(href + "/")) || (href === "/roadmap" && (path.startsWith("/tracks") || path.startsWith("/topics")));
}

/**
 * Places a single highlight under the active link and lets it glide when the route changes,
 * instead of each link painting its own background.
 */
function useActiveHighlight(path: string, axis: "x" | "y") {
  const root = useRef<HTMLElement>(null);
  // `animate` is false for the first placement so the highlight doesn't slide in from the corner.
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number; animate: boolean } | null>(null);
  useLayoutEffect(() => {
    const measure = () => {
      const el = root.current?.querySelector<HTMLElement>('[aria-current="page"]');
      const host = root.current;
      if (!el || !host) { setBox(null); return; }
      const a = el.getBoundingClientRect(), b = host.getBoundingClientRect();
      setBox((prev) => ({ x: a.left - b.left, y: a.top - b.top + host.scrollTop, w: a.width, h: a.height, animate: prev !== null }));
    };
    measure();
    // Re-measure whenever the nav itself changes size (window resize, sidebar collapsing).
    const ro = new ResizeObserver(measure);
    if (root.current) ro.observe(root.current);
    return () => ro.disconnect();
  }, [path, axis]);
  // The drop stretches along its travel, but only when the route changes (not on resize).
  const drop = useRef<HTMLSpanElement>(null);
  const last = useRef(path);
  useEffect(() => {
    if (last.current !== path) squish(drop.current, axis);
    last.current = path;
  }, [path, axis]);
  return { root, box, drop, animate: !!box?.animate };
}

export function SideNav() {
  const path = usePathname();
  const { root, box, drop, animate } = useActiveHighlight(path, "y");
  return (
    <nav ref={root} aria-label="Main" className="relative flex flex-col gap-4 rail:gap-2">
      {box && (
        <span aria-hidden className={cn("absolute left-0 top-0", animate && "transition-[transform,height] duration-(--spring-dur) ease-spring")}
          style={{ width: box.w, height: box.h, transform: `translateY(${box.y}px)` }}>
          <span ref={drop} className="drop block size-full rounded-[1.05rem]" />
        </span>
      )}
      {NAV.map((g) => (
        <div key={g.group}>
          <p className="mb-1 px-3 text-caption font-semibold text-muted rail:sr-only">{g.group}</p>
          <ul className="flex flex-col gap-px">
            {g.items.map(({ href, label, icon: Icon }) => {
              const active = isActive(path, href);
              return (
                <li key={href}>
                  <Link href={href} aria-current={active ? "page" : undefined} title={label}
                    className={cn("group relative flex items-center gap-2.5 rounded-[1.05rem] px-3 py-2 text-[0.9rem] font-medium transition-colors duration-(--dur-fast)",
                      "rail:justify-center rail:px-0 rail:py-2.5",
                      active ? "text-ink" : "text-ink-soft hover:bg-surface-2 hover:text-ink")}>
                    <Icon className={cn("nav-icon size-[18px] shrink-0 transition-colors duration-(--dur-fast)", active ? "text-primary-500" : "text-muted group-hover:text-ink-soft")} aria-hidden />
                    <span className="truncate rail:sr-only">{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

/** Floating tab bar for phones: four destinations plus everything else. */
export function MobileNav() {
  const path = usePathname();
  const { root, box, drop, animate } = useActiveHighlight(path, "x");
  const items = [
    ...NAV.flatMap((g) => g.items).filter((i) => MOBILE.includes(i.href)),
    { href: "/more", label: "More", icon: LayoutGrid },
  ];
  return (
    <nav ref={root} aria-label="Main" className="glass fixed inset-x-4 bottom-[max(env(safe-area-inset-bottom),0.75rem)] z-(--z-nav) mx-auto max-w-md rounded-full p-1 md:hidden">
      <LiquidLens bezel={18} strength={56} />
      {box && (
        <span aria-hidden className={cn("absolute left-0 top-0", animate && "transition-[transform,width] duration-(--spring-dur) ease-spring")}
          style={{ width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px)` }}>
          <span ref={drop} className="drop block size-full rounded-full" />
        </span>
      )}
      <ul className="relative grid grid-cols-5">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/more" ? path === "/more" : isActive(path, href);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined}
                className={cn("flex min-h-[3.25rem] flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[0.68rem] font-semibold transition-[color,transform] duration-(--dur-fast) active:scale-95",
                  active ? "text-primary-700 dark:text-primary-200" : "text-ink-soft hover:text-ink")}>
                <Icon className="nav-icon size-5" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
