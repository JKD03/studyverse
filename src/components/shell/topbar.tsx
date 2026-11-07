"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, LogOut, Palette, PanelLeftClose, Search, Settings, Shirt, User } from "lucide-react";
import { CharacterSvg } from "@/components/characters/character-svg";
import { Menu, MenuContent, MenuGroup, MenuItem, MenuLinkItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { cn } from "@/components/ui/primitives";

export interface Notice { id: string; text: string; when?: string; href: string; tone: "you" | "rival" | "neutral" }

const iconButton = "glass-chip glass-press relative grid size-10 place-items-center rounded-full text-ink-soft hover:text-ink data-[state=open]:text-ink";

/** Searches topics, problems and pages. "/" focuses it from anywhere (except while typing). */
export function SearchBox({ className }: { className?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      e.preventDefault();
      input.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  return (
    <form role="search" action="/search" className={cn("relative", className)}
      onSubmit={(e) => { e.preventDefault(); const q = input.current?.value.trim(); if (q) router.push(`/search?q=${encodeURIComponent(q)}`); }}>
      <label htmlFor="global-search" className="sr-only">Search topics, problems and pages</label>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      <input ref={input} id="global-search" name="q" type="search" autoComplete="off" spellCheck={false} placeholder="Search topics, problems…"
        className="glass-chip h-10 w-full rounded-full pl-10 pr-10 text-callout text-ink placeholder:text-muted focus:outline-none focus-visible:shadow-[0_0_0_2px_var(--sv-ring)]" />
      <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-line-strong px-1.5 text-caption font-bold text-muted sm:block">/</kbd>
    </form>
  );
}

export function NotificationsMenu({ notices }: { notices: Notice[] }) {
  return (
    <Menu label="Notifications">
      <MenuTrigger>
        {(t) => (
          <button {...t} className={iconButton} aria-label={notices.length ? `Notifications, ${notices.length}` : "Notifications, none"}>
            <Bell className="size-[18px]" aria-hidden />
            {notices.length > 0 && <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center rounded-full bg-primary-500 px-1 text-[0.62rem] font-extrabold leading-4 text-white" aria-hidden>{notices.length}</span>}
          </button>
        )}
      </MenuTrigger>
      <MenuContent side="bottom" align="end" className="w-80">
        <MenuGroup label="Notifications">
          {notices.length === 0 ? (
            <p className="px-2.5 py-3 text-footnote text-muted">You&apos;re all caught up. Revisions, partner news and new badges show up here.</p>
          ) : notices.map((n) => (
            <MenuLinkItem key={n.id} href={n.href} className="items-start whitespace-normal py-2"
              icon={<span className={cn("mt-1 size-2 rounded-full", n.tone === "you" ? "bg-you-500" : n.tone === "rival" ? "bg-rival-500" : "bg-butter-500")} />}>
              <span className="block whitespace-normal text-footnote">{n.text}</span>
              {n.when && <span className="block text-caption font-semibold text-muted">{n.when}</span>}
            </MenuLinkItem>
          ))}
        </MenuGroup>
      </MenuContent>
    </Menu>
  );
}

export function ProfileMenu({ name, avatarId, accessory, level, signOut }: { name: string; avatarId: string | null; accessory: string | null; level: number; signOut: () => Promise<void> }) {
  const form = useRef<HTMLFormElement>(null);
  return (
    <Menu label="Your account">
      <MenuTrigger>
        {(t) => (
          <button {...t} aria-label={`${name}, level ${level}. Account menu`}
            className="glass-chip glass-press flex h-10 items-center gap-2 rounded-full py-1 pl-1 pr-3 text-footnote font-bold text-ink">
            <span className="grid size-8 place-items-center overflow-hidden rounded-full bg-surface"><CharacterSvg id={avatarId} size={28} accessory={accessory} /></span>
            <span className="hidden max-w-28 truncate sm:block">{name}</span>
            <span className="text-muted">Lv {level}</span>
          </button>
        )}
      </MenuTrigger>
      <MenuContent side="bottom" align="end" className="w-60">
        <MenuLinkItem href="/settings" icon={<User />}>Profile &amp; settings</MenuLinkItem>
        <MenuLinkItem href="/settings#appearance" icon={<Palette />}>Theme</MenuLinkItem>
        <MenuLinkItem href="/characters" icon={<Shirt />}>Characters</MenuLinkItem>
        <MenuSeparator />
        <MenuItem icon={<LogOut />} onSelect={() => form.current?.requestSubmit()}>Sign out</MenuItem>
        <form ref={form} action={signOut} hidden />
      </MenuContent>
    </Menu>
  );
}

export function SettingsLink() {
  return <Link href="/settings" className={iconButton} aria-label="Settings" title="Settings"><Settings className="size-[18px]" aria-hidden /></Link>;
}

/** Collapses the desktop sidebar to an icon rail (remembered on this device). */
export function SidebarToggle() {
  const [rail, setRail] = useState(false);
  // The boot script already applied the remembered state before paint; mirror it once mounted.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read the applied attribute once
  useEffect(() => setRail(document.documentElement.dataset.nav === "rail"), []);
  const toggle = () => {
    const next = !rail;
    setRail(next);
    if (next) document.documentElement.dataset.nav = "rail"; else delete document.documentElement.dataset.nav;
    try { localStorage.setItem("sv-nav", next ? "rail" : "full"); } catch { /* storage unavailable */ }
  };
  return (
    <button type="button" onClick={toggle} aria-pressed={rail} aria-label="Collapse sidebar" title={rail ? "Expand sidebar" : "Collapse sidebar"}
      className="hidden size-9 place-items-center rounded-full text-muted transition-[background-color,color,transform] duration-(--dur-fast) hover:bg-ink/[0.06] hover:text-ink active:scale-95 lg:grid">
      <PanelLeftClose className="size-[18px] transition-transform duration-(--dur-base) [[data-nav=rail]_&]:rotate-180" aria-hidden />
    </button>
  );
}
