"use client";

import { cloneElement, isValidElement, useEffect, useId, useRef, useState, type ComponentProps, type ReactElement, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "./primitives";
import { squish } from "./squish";
import { usePresence } from "./use-presence";

/**
 * Liquid Glass building blocks. The materials live in globals.css (.glass-chip thin, .glass regular,
 * .glass-strong / .glass-thick heavy) so server components can use the classes directly too.
 * Glass is for things that float: navigation, controls, menus, bubbles, toasts. Content sits on
 * sheets and tiles, and controls inside any surface use a well and a drop.
 */
export function GlassPanel({ strong, className, ...props }: ComponentProps<"div"> & { strong?: boolean }) {
  return <div className={cn(strong ? "glass-strong" : "glass", "rounded-[var(--radius-panel)]", className)} {...props} />;
}

/** A pill row of floating controls. Arrow keys move between them, like a native toolbar. */
export function FloatingActionBar({ className, label, onKeyDown, ...props }: ComponentProps<"div"> & { label: string }) {
  return (
    <div role="toolbar" aria-label={label} className={cn("glass relative flex items-center gap-1 rounded-full p-1", className)}
      onKeyDown={(e) => {
        onKeyDown?.(e);
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        const items = [...e.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled)")];
        const i = items.indexOf(document.activeElement as HTMLElement);
        if (i < 0) return;
        e.preventDefault();
        items[(i + (e.key === "ArrowRight" ? 1 : -1) + items.length) % items.length].focus();
      }} {...props} />
  );
}

export interface SegmentOption<T extends string> { value: T; label: ReactNode; icon?: ReactNode }

/** Radio-style segmented control: a glass drop that glides along its groove, stretching as it goes. */
export function GlassSegmentedControl<T extends string>({ label, options, value, onChange, className, size = "md" }: {
  label: string; options: SegmentOption<T>[]; value: T; onChange: (v: T) => void; className?: string; size?: "sm" | "md";
}) {
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const drop = useRef<HTMLSpanElement>(null);
  const choose = (next: number) => {
    if (next !== index) squish(drop.current);
    onChange(options[next].value);
  };
  const move = (dir: number) => {
    const next = (index + dir + options.length) % options.length;
    choose(next);
    refs.current[next]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label}
      className={cn("well relative grid rounded-full p-[3px]", className)}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); move(1); }
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      }}>
      <span aria-hidden className="absolute inset-y-[3px] left-[3px] transition-transform duration-(--spring-dur) ease-spring"
        style={{ width: `calc((100% - 6px) / ${options.length})`, transform: `translateX(${index * 100}%)` }}>
        <span ref={drop} className="drop block size-full rounded-full" />
      </span>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button key={o.value} ref={(el) => { refs.current[i] = el; }} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1}
            onClick={() => choose(i)}
            className={cn("relative z-10 flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-semibold transition-[color,transform] duration-(--dur-fast) active:scale-[0.96] pointer-coarse:min-h-10",
              size === "sm" ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm",
              on ? "text-ink" : "text-muted hover:text-ink")}>
            {o.icon}{o.label}
          </button>
        );
      })}
    </div>
  );
}

// Once one tooltip has shown, neighbours open instantly for a moment (toolbar scanning feels fast).
let lastTipClosedAt = 0;

/**
 * Hover/focus tooltip. Waits ~450ms before the first one appears so passing the pointer over a
 * toolbar doesn't flash labels; Escape hides it. The trigger keeps its own accessible name.
 */
export function GlassTooltip({ tip, children, className, side = "top" }: { tip: string; children: ReactNode; className?: string; side?: "top" | "bottom" }) {
  const [open, setOpen] = useState(false);
  const [instant, setInstant] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const id = useId();
  const show = (delay: number) => {
    if (timer.current) clearTimeout(timer.current);
    const quick = performance.now() - lastTipClosedAt < 400;
    timer.current = setTimeout(() => { setInstant(quick); setOpen(true); }, quick ? 0 : delay);
  };
  const hide = () => {
    if (timer.current) clearTimeout(timer.current);
    if (open) lastTipClosedAt = performance.now();
    setOpen(false);
  };
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  return (
    <span className={cn("relative inline-flex", className)}
      onPointerEnter={(e) => e.pointerType === "mouse" && show(450)} onPointerLeave={hide}
      onFocus={() => show(0)} onBlur={hide} onKeyDown={(e) => e.key === "Escape" && hide()}>
      {/* The description belongs on the focusable trigger itself. */}
      {isValidElement(children) ? cloneElement(children as ReactElement<{ "aria-describedby"?: string }>, { "aria-describedby": open ? id : undefined }) : children}
      {open && (
        <span id={id} role="tooltip"
          className={cn("glass-thick pointer-events-none absolute left-1/2 z-(--z-tooltip) -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-1.5 text-caption font-semibold text-ink",
            side === "top" ? "bottom-full mb-2" : "top-full mt-2", !instant && "animate-[fade_125ms_ease-out]")}>
          {tip}
        </span>
      )}
    </span>
  );
}

/** Locks page scroll while a modal surface is open, without layout shift from the scrollbar. */
function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const { style } = document.documentElement;
    const gap = window.innerWidth - document.documentElement.clientWidth;
    const prev = { overflow: style.overflow, paddingRight: style.paddingRight };
    style.overflow = "hidden";
    if (gap > 0) style.paddingRight = `${gap}px`;
    return () => { style.overflow = prev.overflow; style.paddingRight = prev.paddingRight; };
  }, [active]);
}

/**
 * Modal dialog. Centred on wider screens; on phones it rises as a bottom sheet within thumb reach.
 * Scrim dims the page, focus is trapped and restored, Escape and the scrim close it, and it exits
 * as smoothly as it entered. Modals keep a centred transform origin (they aren't anchored).
 */
export function GlassDialog({ open, onClose, title, description, children, actions, size = "sm", dismissible = true }: {
  open: boolean; onClose: () => void; title: string; description?: ReactNode; children?: ReactNode; actions?: ReactNode;
  size?: "sm" | "md" | "lg"; dismissible?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();
  const { mounted, state } = usePresence(open, 220);
  useScrollLock(open);
  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const focusables = () => [...(panel.current?.querySelectorAll<HTMLElement>("button:not([disabled]), [href], input:not([disabled]), textarea, select, [tabindex='0']") ?? [])];
    (panel.current?.querySelector<HTMLElement>("[data-autofocus]") ?? focusables().find((el) => !el.dataset.close) ?? panel.current)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && dismissible) { e.preventDefault(); onClose(); }
      if (e.key === "Tab" && panel.current) {
        const items = focusables();
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); previous?.focus?.(); };
  }, [open, onClose, dismissible]);
  if (!mounted || typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-(--z-dialog) grid items-end justify-items-center sm:place-items-center sm:p-4">
      <div aria-hidden data-state={state} className="presence-fade absolute inset-0 bg-(--scrim) backdrop-blur-[3px]" onClick={dismissible ? onClose : undefined} />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1} data-state={state}
        className={cn("glass-thick presence-sheet relative max-h-[calc(100dvh-2rem)] w-full overflow-y-auto overscroll-contain rounded-t-[var(--radius-panel)] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] outline-none [--sheet-from:24px] sm:rounded-[var(--radius-panel)] sm:pb-6 sm:[--sheet-from:10px]",
          { sm: "sm:max-w-md", md: "sm:max-w-xl", lg: "sm:max-w-3xl" }[size])}>
        <span aria-hidden className="mx-auto -mt-2 mb-4 block h-1 w-10 rounded-full bg-ink/15 sm:hidden" />
        <div className="flex items-start gap-3">
          <h2 id={id} className="flex-1 font-display text-title-3 font-semibold text-ink">{title}</h2>
          {dismissible && (
            <button type="button" data-close="true" onClick={onClose} aria-label="Close"
              className="-mr-2 -mt-1 grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-muted transition-[background-color,color,transform] duration-(--dur-fast) hover:bg-ink/[0.1] hover:text-ink active:scale-95">
              <X className="size-4.5" />
            </button>
          )}
        </div>
        {description && <div className="mt-1.5 text-callout text-ink-soft">{description}</div>}
        {children && <div className="mt-4">{children}</div>}
        {actions && <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{actions}</div>}
      </div>
    </div>,
    document.body,
  );
}
