"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { ArrowRight, Bell, BookOpen, Code2, LayoutGrid, LogOut, Palette, PanelLeftClose, PlayCircle, Search, Settings, Shirt, User } from "lucide-react";
import { CharacterSvg } from "@/components/characters/character-svg";
import { LiquidLens } from "@/components/ui/liquid-lens";
import { Menu, MenuContent, MenuGroup, MenuItem, MenuLinkItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { cn } from "@/components/ui/primitives";

export interface Notice { id: string; text: string; when?: string; href: string; tone: "you" | "rival" | "neutral" }

// Plain on purpose: these sit inside the header's glass capsule, and glass never nests.
const groupItem = "transition-[background-color,color,transform] duration-(--dur-fast) hover:bg-surface-2 active:scale-95 data-[state=open]:bg-surface-2";
const iconButton = `${groupItem} relative grid size-10 place-items-center rounded-full text-ink-soft hover:text-ink data-[state=open]:text-ink`;

type Hit = { kind: "topic" | "problem" | "video" | "page"; id: string; title: string; href: string; meta?: string };
const KIND_ICON = { topic: BookOpen, problem: Code2, video: PlayCircle, page: LayoutGrid } as const;
const KIND_LABEL = { topic: "Topic", problem: "Problem", video: "Video", page: "Page" } as const;

/**
 * Global search: results appear as you type (topics, problems, videos, pages); arrows move,
 * Enter opens the highlighted result or the full results page, Escape closes. "/" focuses it.
 */
export function SearchBox({ className, defaultValue = "" }: { className?: string; defaultValue?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const listId = useId();
  const [q, setQ] = useState(defaultValue);
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return;
      e.preventDefault();
      input.current?.focus();
    };
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => { document.removeEventListener("keydown", onKey); document.removeEventListener("pointerdown", onDown); };
  }, []);

  // Debounced live results; a newer query cancels the older request.
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        if (res.ok) { setHits(((await res.json()) as { hits: Hit[] }).hits); setActive(-1); }
      } catch { /* aborted or offline: keep the previous results */ }
      finally { if (!ctrl.signal.aborted) setLoading(false); }
    }, 160);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [q]);

  const go = (href: string) => { setOpen(false); input.current?.blur(); router.push(href); };
  const submit = () => {
    const term = q.trim();
    if (!term) return;
    go(active >= 0 && hits[active] ? hits[active].href : `/search?q=${encodeURIComponent(term)}`);
  };
  const show = open && q.trim().length >= 2;

  return (
    <form ref={box} role="search" action="/search" className={cn("relative", className)} onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <label htmlFor={`${listId}-input`} className="sr-only">Search topics, problems, videos and pages</label>
      <div className="glass relative rounded-full transition-shadow duration-(--dur-fast) focus-within:shadow-[var(--bevel),0_0_0_2.5px_var(--sv-ring),var(--glass-shadow)]">
      <LiquidLens />
      <Search className="pointer-events-none absolute left-4.5 top-1/2 size-[1.125rem] -translate-y-1/2 text-muted" aria-hidden />
      <input ref={input} id={`${listId}-input`} name="q" type="search" autoComplete="off" spellCheck={false} placeholder="Search topics, problems…"
        role="combobox" aria-expanded={show} aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={show && active >= 0 ? `${listId}-${active}` : undefined}
        value={q} onChange={(e) => { const v = e.target.value; setQ(v); setOpen(true); if (v.trim().length < 2) setHits([]); }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((a) => Math.min(hits.length - 1, a + 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
          else if (e.key === "Escape") { setOpen(false); setActive(-1); }
        }}
        className="h-12 w-full rounded-full bg-transparent pl-12 pr-12 text-callout text-ink placeholder:text-muted focus:outline-none" />
      <kbd className="pointer-events-none absolute right-4 top-1/2 hidden size-6 -translate-y-1/2 place-items-center rounded-lg bg-surface-2 font-sans text-caption font-semibold text-muted sm:grid">/</kbd>
      </div>
      {show && (
        <div className="glass-thick presence absolute inset-x-0 top-full z-(--z-popover) mt-2 overflow-hidden rounded-[var(--radius-menu)] p-1.5" data-state="open" style={{ ["--origin" as string]: "50% 0" }}>
          <ul id={listId} role="listbox" aria-label="Search results" className="max-h-[min(60vh,420px)] overflow-y-auto">
            {hits.length === 0 ? (
              <li role="presentation" className="px-3 py-3 text-footnote text-muted">{loading ? "Searching…" : `No matches for “${q.trim()}”`}</li>
            ) : hits.map((h, i) => {
              const Icon = KIND_ICON[h.kind];
              return (
                <li key={`${h.kind}-${h.id}`} id={`${listId}-${i}`} role="option" aria-selected={i === active}
                  onPointerEnter={() => setActive(i)} onClick={() => go(h.href)}
                  className={cn("flex cursor-pointer items-center gap-2.5 rounded-[var(--radius-item)] px-2.5 py-2 text-callout", i === active ? "bg-primary-300/30 text-ink" : "text-ink-soft")}>
                  <span className="app-icon size-8 shrink-0 rounded-[0.65rem]"><Icon className="size-4" aria-hidden /></span>
                  <span className="min-w-0 flex-1 truncate font-medium">{h.title}</span>
                  <span className="shrink-0 text-caption capitalize text-muted">{h.kind === "problem" ? h.meta : KIND_LABEL[h.kind]}</span>
                </li>
              );
            })}
          </ul>
          <button type="submit" className="mt-1 flex w-full items-center justify-between rounded-[var(--radius-item)] px-2.5 py-2 text-footnote font-semibold text-primary-500 hover:bg-ink/[0.05]">
            See all results for {`“${q.trim()}”`}<ArrowRight className="size-4" aria-hidden />
          </button>
        </div>
      )}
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
            {notices.length > 0 && <span className="absolute right-1.5 top-1.5 grid min-w-4 place-items-center accent-fill rounded-full px-1 text-[0.62rem] font-bold leading-4" aria-hidden>{notices.length}</span>}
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
            className={cn(groupItem, "flex h-10 items-center gap-2 rounded-full py-1 pl-1 pr-3 text-footnote font-semibold text-ink")}>
            <span className="grid size-8 place-items-center drop overflow-hidden rounded-full"><CharacterSvg id={avatarId} size={28} accessory={accessory} /></span>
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
      className="hidden size-9 shrink-0 place-items-center rounded-full text-muted transition-[background-color,color,transform] duration-(--dur-fast) hover:bg-ink/[0.06] hover:text-ink active:scale-95 lg:grid">
      <PanelLeftClose className="size-[18px] transition-transform duration-(--dur-base) [[data-nav=rail]_&]:rotate-180" aria-hidden />
    </button>
  );
}
