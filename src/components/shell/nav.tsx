"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award, BarChart3, BookOpen, CalendarClock, Gauge, History, Home, Library, Map, Mic, PlayCircle, Settings,
  Shirt, Swords, Trophy, Users, Coffee,
} from "lucide-react";
import { cn } from "@/components/ui/primitives";

export const NAV = [
  { group: "Study", items: [
    { href: "/dashboard", label: "Dashboard", icon: Home },
    { href: "/roadmap", label: "Roadmap", icon: Map },
    { href: "/problems", label: "Problems", icon: Library },
    { href: "/videos", label: "Videos", icon: PlayCircle },
    { href: "/revision", label: "Revision", icon: CalendarClock },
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

const MOBILE = ["/dashboard", "/roadmap", "/problems", "/study-room", "/leaderboard"];

function isActive(path: string, href: string) {
  return path === href || (href !== "/dashboard" && path.startsWith(href + "/")) || (href === "/roadmap" && (path.startsWith("/tracks") || path.startsWith("/topics")));
}

export function SideNav() {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="flex flex-col gap-5">
      {NAV.map((g) => (
        <div key={g.group}>
          <p className="mb-1.5 px-3 text-[0.7rem] font-extrabold uppercase tracking-[0.16em] text-muted/80">{g.group}</p>
          <ul className="flex flex-col gap-0.5">
            {g.items.map(({ href, label, icon: Icon }) => {
              const active = isActive(path, href);
              return (
                <li key={href}>
                  <Link href={href} aria-current={active ? "page" : undefined}
                    className={cn("flex items-center gap-2.5 rounded-xl px-3 py-2 text-[0.93rem] font-semibold transition-colors",
                      active ? "bg-pink-100 text-pink-700 dark:bg-pink-700/25 dark:text-pink-100" : "text-ink-soft hover:bg-surface-2 hover:text-ink")}>
                    <Icon className="size-[18px]" aria-hidden />
                    {label}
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

export function MobileNav() {
  const path = usePathname();
  const items = NAV.flatMap((g) => g.items).filter((i) => MOBILE.includes(i.href));
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 backdrop-blur lg:hidden">
      <ul className="mx-auto flex max-w-lg justify-around px-2 pb-[max(env(safe-area-inset-bottom),0.4rem)] pt-1.5">
        {items.map(({ href, label, icon: Icon }) => {
          const active = isActive(path, href);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined}
                className={cn("flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[0.68rem] font-bold",
                  active ? "text-pink-500" : "text-muted")}>
                <Icon className="size-5" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
        <li>
          <Link href="/more" className={cn("flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1 text-[0.68rem] font-bold", path === "/more" ? "text-pink-500" : "text-muted")}>
            <BookOpen className="size-5" aria-hidden />
            More
          </Link>
        </li>
      </ul>
    </nav>
  );
}
