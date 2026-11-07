"use client";

import { useRef, useState, useTransition } from "react";
import { Check } from "lucide-react";
import { cn } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { updatePreferences } from "@/app/actions/activity";
import { THEMES, THEME_META, applyTheme, type ThemeId } from "@/lib/theme";

/**
 * Three theme cards, each a miniature dashboard rendered with that theme's real tokens (a nested
 * data-theme scopes the variables). Choosing one applies instantly, then saves to your profile.
 */
export function ThemePicker({ value, onChange, save = (theme) => updatePreferences({ theme }) }: {
  value: ThemeId; onChange?: (t: ThemeId) => void;
  /** Persists the choice; defaults to the profile preference. */
  save?: (t: ThemeId) => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  const [theme, setTheme] = useState(value);
  const [, start] = useTransition();
  const toast = useToast();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  const choose = (t: ThemeId) => {
    if (t === theme) return;
    const previous = theme;
    setTheme(t);
    onChange?.(t);
    applyTheme(t);
    start(async () => {
      const r = await save(t);
      if (!r.ok) {
        applyTheme(previous);
        setTheme(previous);
        onChange?.(previous);
        toast({ kind: "error", title: "Couldn't save your theme", body: r.error });
      }
    });
  };

  return (
    <div role="radiogroup" aria-label="Theme" className="grid gap-3 sm:grid-cols-3"
      onKeyDown={(e) => {
        const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!dir) return;
        e.preventDefault();
        const i = (THEMES.indexOf(theme) + dir + THEMES.length) % THEMES.length;
        choose(THEMES[i]);
        refs.current[i]?.focus();
      }}>
      {THEMES.map((t, i) => {
        const on = t === theme;
        return (
          <button key={t} ref={(el) => { refs.current[i] = el; }} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1}
            data-testid={`theme-${t}`} onClick={() => choose(t)}
            className={cn("group rounded-[var(--radius-card)] p-1.5 text-left transition-[box-shadow,transform] duration-(--dur-base) ease-out-strong active:scale-[0.98]",
              on ? "shadow-[0_0_0_2px_var(--color-primary-500),var(--sv-shadow)]" : "shadow-[0_0_0_1px_var(--sv-border)] hover:shadow-[0_0_0_1px_var(--sv-border-strong),var(--sv-shadow)]")}>
            <ThemePreview theme={t} />
            <span className="flex items-center justify-between gap-2 px-1.5 pb-1 pt-2.5">
              <span>
                <span className="block text-callout font-bold text-ink">{THEME_META[t].name}</span>
                <span className="block text-caption text-muted">{THEME_META[t].blurb}</span>
              </span>
              <span aria-hidden className={cn("grid size-6 place-items-center rounded-full transition-[transform,opacity,background-color] duration-(--spring-dur) ease-spring",
                on ? "scale-100 bg-primary-500 text-white opacity-100" : "scale-50 opacity-0")}>
                <Check className="size-3.5" strokeWidth={3} />
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** A tiny dashboard: sidebar, battle card with both scores, a chart and a glass chip. */
function ThemePreview({ theme }: { theme: ThemeId }) {
  return (
    <span data-theme={theme} aria-hidden
      className="relative block h-28 overflow-hidden rounded-[0.9rem] text-ink [background:var(--ambient),var(--sv-bg)]">
      <span className="glass absolute inset-y-2 left-2 w-7 rounded-lg" />
      <span className="absolute left-11 right-2 top-2 rounded-lg bg-surface p-2 shadow-soft">
        <span className="flex items-end justify-between">
          <span className="h-3 w-9 rounded-full bg-you-500/85" />
          <span className="h-1.5 w-5 rounded-full bg-line-strong" />
          <span className="h-3 w-7 rounded-full bg-rival-500/85" />
        </span>
        <svg viewBox="0 0 100 26" className="mt-2 h-6 w-full" preserveAspectRatio="none">
          <polyline points="0,20 20,14 40,16 60,8 80,10 100,4" fill="none" stroke="var(--color-you-500)" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
          <polyline points="0,22 20,19 40,12 60,14 80,9 100,11" fill="none" stroke="var(--color-rival-500)" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
        </svg>
      </span>
      <span className="glass-chip absolute bottom-2 left-11 h-5 w-16 rounded-full" />
      <span className="absolute bottom-2 right-2 h-5 w-10 rounded-full bg-primary-500" />
    </span>
  );
}
