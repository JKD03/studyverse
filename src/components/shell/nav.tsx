"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import {
  Award, BarChart3, CalendarClock, Gauge, History, Home, LayoutGrid, Library, Map, Mic, PlayCircle, Settings,
  Shirt, Swords, Trophy, Users, Coffee, ClipboardCheck,
} from "lucide-react";
import { cn } from "@/components/ui/primitives";

export const NAV = [
  { group: "Study", items: [
    { href: "/dashboard", label: "Home", icon: Home },
    { href: "/roadmap", label: "Roadmap", icon: Map },
    { href: "/problems", label: "Problems", icon: Library },
    { href: "/assess", label: "Assessments", icon: ClipboardCheck },
    { href: "/revision", label: "Revision", icon: CalendarClock },
    { href: "/videos", label: "Videos", icon: PlayCircle },
  ] },
  { group: "Together", items: [
    { href: "/study-room", label: "Study room", icon: Coffee },
    { href: "/compare", label: "Compare", icon: Users },
    { href: "/leaderboard", label: "Leaderboard", icon: Trophy },
    { href: "/challenges", label: "Challenges", icon: Swords },
  ] },
  { group: "Progress", items: [
    { href: "/mock-interview", label: "Mock interviews", icon: Mic },
    { href: "/readiness", label: "Readiness", icon: Gauge },
    { href: "/analytics", label: "Analytics", icon: BarChart3 },
    { href: "/achievements", label: "Achievements", icon: Award },
    { href: "/history", label: "History", icon: History },
  ] },
  { group: "You", items: [
    { href: "/characters", label: "Characters", icon: Shirt },
    { href: "/settings", label: "Settings", icon: Settings },
  ] },
];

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
  return { root, box, animate: !!box?.animate };
}

export function SideNav() {
  const path = usePathname();
  const { root, box, animate } = useActiveHighlight(path, "y");
  return (
    <nav ref={root} aria-label="Main" className="relative flex flex-col gap-4 rail:gap-2">
      {box && (
        <span aria-hidden className={cn("absolute left-0 top-0 rounded-xl bg-white/85 shadow-[0_1px_2px_rgb(60_40_70/0.08),0_4px_12px_-4px_rgb(60_40_70/0.16)] dark:bg-white/10",
          animate && "transition-[transform,height] duration-(--spring-dur) ease-spring")}
          style={{ width: box.w, height: box.h, transform: `translateY(${box.y}px)` }} />
      )}
      {NAV.map((g) => (
        <div key={g.group}>
          <p className="mb-1 px-3 text-caption font-bold text-muted rail:sr-only">{g.group}</p>
          <ul className="flex flex-col gap-px">
            {g.items.map(({ href, label, icon: Icon }) => {
              const active = isActive(path, href);
              return (
                <li key={href}>
                  <Link href={href} aria-current={active ? "page" : undefined} title={label}
                    className={cn("group relative flex items-center gap-2.5 rounded-xl px-3 py-[0.45rem] text-[0.92rem] font-semibold transition-colors duration-(--dur-fast)",
                      "rail:justify-center rail:px-0 rail:py-2.5",
                      active ? "text-ink" : "text-ink-soft hover:bg-white/45 hover:text-ink dark:hover:bg-white/5")}>
                    <Icon className={cn("size-[18px] shrink-0 transition-colors duration-(--dur-fast)", active ? "text-primary-500" : "text-muted group-hover:text-ink-soft")} aria-hidden />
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
  const { root, box, animate } = useActiveHighlight(path, "x");
  const items = [
    ...NAV.flatMap((g) => g.items).filter((i) => MOBILE.includes(i.href)),
    { href: "/more", label: "More", icon: LayoutGrid },
  ];
  return (
    <nav ref={root} aria-label="Main" className="glass-strong fixed inset-x-3 bottom-[max(env(safe-area-inset-bottom),0.75rem)] z-(--z-nav) mx-auto max-w-md rounded-[1.6rem] p-1.5 md:hidden">
      {box && (
        <span aria-hidden className={cn("absolute left-0 top-0 rounded-[1.15rem] bg-white/85 shadow-[0_1px_2px_rgb(60_40_70/0.08)] dark:bg-white/12",
          animate && "transition-[transform,width] duration-(--spring-dur) ease-spring")}
          style={{ width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px)` }} />
      )}
      <ul className="relative grid grid-cols-5">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/more" ? path === "/more" : isActive(path, href);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined}
                className={cn("flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-[1.15rem] px-1 text-[0.68rem] font-bold transition-[color,transform] duration-(--dur-fast) active:scale-95",
                  active ? "text-primary-700 dark:text-primary-200" : "text-muted hover:text-ink")}>
                <Icon className="size-5" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
