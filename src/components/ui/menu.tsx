"use client";

import Link from "next/link";
import { createContext, use, useCallback, useEffect, useId, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Check } from "lucide-react";
import { cn } from "./primitives";
import { usePresence, useAnchoredPosition, type Align, type Side } from "./use-presence";

/**
 * Floating glass menu, composed from parts:
 *
 *   <Menu label="Bunny actions">
 *     <MenuTrigger>{(p) => <button {...p}>…</button>}</MenuTrigger>
 *     <MenuContent side="top" align="end">
 *       <MenuGroup label="Activities"><MenuRadioItem checked onSelect={…}>Study</MenuRadioItem></MenuGroup>
 *       <MenuSeparator /><MenuLinkItem href="/characters">Change character</MenuLinkItem>
 *     </MenuContent>
 *   </Menu>
 *
 * Renders in a portal so rounded, clipped containers can't cut it off; flips and shifts to stay on
 * screen; grows out of its trigger. Keyboard: Enter/Space/↓ open on the first item, ↑ on the last,
 * arrows/Home/End move, letters jump, Escape closes and returns focus. Pointer presses inside never
 * close it; choosing an item does.
 */
interface MenuCtx {
  open: boolean;
  setOpen: (open: boolean, focus?: "first" | "last" | "trigger" | "none") => void;
  focusIntentRef: RefObject<"first" | "last" | "trigger" | "none">;
  triggerRef: RefObject<HTMLButtonElement | null>;
  contentId: string;
  triggerId: string;
  label: string;
}
const Ctx = createContext<MenuCtx | null>(null);
const useMenu = () => {
  const ctx = use(Ctx);
  if (!ctx) throw new Error("Menu parts must be inside <Menu>");
  return ctx;
};

export function Menu({ label, children, onOpenChange }: { label: string; children: ReactNode; onOpenChange?: (open: boolean) => void }) {
  const [open, setOpenState] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const focusIntentRef = useRef<"first" | "last" | "trigger" | "none">("first");
  const contentId = useId();
  const triggerId = useId();
  const setOpen = useCallback((next: boolean, focus: "first" | "last" | "trigger" | "none" = next ? "first" : "trigger") => {
    focusIntentRef.current = focus;
    setOpenState(next);
    onOpenChange?.(next);
    if (!next && focus === "trigger") requestAnimationFrame(() => triggerRef.current?.focus());
  }, [onOpenChange]);
  const value = useMemo(() => ({ open, setOpen, focusIntentRef, triggerRef, contentId, triggerId, label }), [open, setOpen, contentId, triggerId, label]);
  return <Ctx value={value}>{children}</Ctx>;
}

export interface MenuTriggerProps {
  ref: RefObject<HTMLButtonElement | null>;
  id: string;
  type: "button";
  "aria-haspopup": "menu";
  "aria-expanded": boolean;
  "aria-controls": string | undefined;
  "data-state": "open" | "closed";
  onClick: () => void;
  onKeyDown: (e: KeyboardEvent<HTMLButtonElement>) => void;
}

export function MenuTrigger({ children }: { children: (props: MenuTriggerProps) => ReactNode }) {
  const { open, setOpen, triggerRef, contentId, triggerId } = useMenu();
  return children({
    ref: triggerRef, id: triggerId, type: "button", "aria-haspopup": "menu", "aria-expanded": open,
    "aria-controls": open ? contentId : undefined, "data-state": open ? "open" : "closed",
    onClick: () => setOpen(!open, open ? "trigger" : "first"),
    onKeyDown: (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setOpen(true, e.key === "ArrowUp" ? "last" : "first");
      }
    },
  });
}

const ITEMS = '[role^="menuitem"]:not([aria-disabled="true"])';

export function MenuContent({ children, side = "bottom", align = "start", className }: { children: ReactNode; side?: Side; align?: Align; className?: string }) {
  const { open, setOpen, focusIntentRef, triggerRef, contentId, label } = useMenu();
  const { mounted, state } = usePresence(open, 160);
  const panel = useRef<HTMLDivElement>(null);
  const pos = useAnchoredPosition(mounted, triggerRef, panel, side, align);
  const typed = useRef({ text: "", at: 0 });

  // Move focus in once the panel exists.
  useEffect(() => {
    if (!open || !pos) return;
    const items = panel.current ? [...panel.current.querySelectorAll<HTMLElement>(ITEMS)] : [];
    if (!items.length) return;
    if (focusIntentRef.current === "last") items[items.length - 1].focus();
    else if (focusIntentRef.current !== "none") (items.find((i) => i.getAttribute("aria-checked") === "true") ?? items[0]).focus();
    focusIntentRef.current = "none";
  }, [open, pos, focusIntentRef]);

  // Outside presses close without stealing focus; presses inside (padding, labels) never close.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (panel.current?.contains(t) || triggerRef.current?.contains(t)) return;
      setOpen(false, "none");
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, setOpen, triggerRef]);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const items = [...e.currentTarget.querySelectorAll<HTMLElement>(ITEMS)];
    const i = items.indexOf(document.activeElement as HTMLElement);
    const go = (n: number) => { e.preventDefault(); items[(n + items.length) % items.length]?.focus(); };
    switch (e.key) {
      case "ArrowDown": return go(i + 1);
      case "ArrowUp": return go(i < 0 ? items.length - 1 : i - 1);
      case "Home": return go(0);
      case "End": return go(items.length - 1);
      case "Escape": e.preventDefault(); e.stopPropagation(); return setOpen(false, "trigger");
      // Tab returns to the trigger first, so focus continues from where the menu was opened
      // (the panel itself lives at the end of <body>).
      case "Tab": e.preventDefault(); return setOpen(false, "trigger");
    }
    if (e.key.length === 1 && /\S/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const now = performance.now();
      typed.current = { text: (now - typed.current.at < 600 ? typed.current.text : "") + e.key.toLowerCase(), at: now };
      const order = [...items.slice(i + 1), ...items.slice(0, i + 1)];
      order.find((el) => el.textContent?.trim().toLowerCase().startsWith(typed.current.text))?.focus();
    }
  };

  if (!mounted || typeof document === "undefined") return null;
  return createPortal(
    <div ref={panel} id={contentId} role="menu" aria-label={label} data-state={state} data-side={pos?.side}
      onKeyDown={onKeyDown}
      className={cn("glass-thick presence fixed z-(--z-popover) min-w-52 overflow-y-auto overscroll-contain rounded-[var(--radius-menu)] p-1.5 outline-none", className)}
      style={{ top: pos?.top ?? -9999, left: pos?.left ?? -9999, maxHeight: pos?.maxHeight, visibility: pos ? undefined : "hidden", ["--origin" as string]: pos?.origin }}>
      {children}
    </div>,
    document.body,
  );
}

export function MenuGroup({ label, children }: { label?: string; children: ReactNode }) {
  const id = useId();
  return (
    <div role="group" aria-labelledby={label ? id : undefined}>
      {label && <p id={id} className="px-2.5 pb-1 pt-1.5 text-caption font-bold text-muted">{label}</p>}
      {children}
    </div>
  );
}

export function MenuSeparator() {
  return <div role="separator" className="mx-2 my-1.5 h-px bg-line" />;
}

const itemClass = cn(
  "group/item flex w-full cursor-pointer select-none items-center gap-2.5 rounded-[var(--radius-item)] px-2 py-1.5 text-left text-callout font-semibold text-ink-soft outline-none",
  "transition-[background-color,color,transform,box-shadow] duration-(--dur-fast) ease-out pointer-coarse:min-h-11",
  "hover:bg-ink/[0.05] hover:text-ink active:scale-[0.98] aria-checked:text-ink",
  // Keyboard focus gets a clear tinted fill plus an inset ring, readable on the glass.
  "focus-visible:bg-secondary-100 focus-visible:text-ink focus-visible:shadow-[inset_0_0_0_1.5px_var(--color-secondary-300)] focus-visible:outline-none",
  "aria-disabled:cursor-not-allowed aria-disabled:opacity-45 dark:hover:bg-white/10 dark:focus-visible:bg-secondary-700/35",
);

function ItemIcon({ icon }: { icon?: ReactNode }) {
  if (!icon) return null;
  return <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-lg bg-surface/80 text-primary-500 shadow-[0_0_0_1px_var(--sv-border)] transition-colors group-aria-checked/item:bg-primary-500 group-aria-checked/item:text-white group-aria-checked/item:shadow-none dark:bg-white/8 [&>svg]:size-4">{icon}</span>;
}

type ItemProps = Omit<ComponentProps<"button">, "onSelect"> & { icon?: ReactNode; hint?: ReactNode; onSelect?: () => void };

/** A command. Closes the menu (focus returns to the trigger) unless the handler calls preventDefault on the click. */
export function MenuItem({ icon, hint, children, onSelect, onClick, disabled, className, ...props }: ItemProps) {
  const { setOpen } = useMenu();
  return (
    <button type="button" role="menuitem" tabIndex={-1} aria-disabled={disabled || undefined} className={cn(itemClass, className)}
      onClick={(e) => {
        if (disabled) return;
        onClick?.(e);
        if (e.defaultPrevented) return;
        onSelect?.();
        setOpen(false, "trigger");
      }} {...props}>
      <ItemIcon icon={icon} />
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {hint && <span className="text-caption font-semibold text-muted">{hint}</span>}
    </button>
  );
}

/** One of a set of mutually exclusive choices; `checked` marks the current one. */
export function MenuRadioItem({ checked, ...props }: ItemProps & { checked: boolean }) {
  return <MenuItem role="menuitemradio" aria-checked={checked} hint={checked ? <Check className="size-4 text-primary-500" aria-hidden /> : props.hint} {...props} />;
}

export function MenuLinkItem({ icon, hint, children, className, ...props }: ComponentProps<typeof Link> & { icon?: ReactNode; hint?: ReactNode }) {
  const { setOpen } = useMenu();
  return (
    <Link role="menuitem" tabIndex={-1} className={cn(itemClass, className)} onClick={() => setOpen(false, "none")} {...props}>
      <ItemIcon icon={icon} />
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {hint}
    </Link>
  );
}
