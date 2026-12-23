"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { cn } from "./primitives";
import { Sparkburst } from "./sparkburst";
import { emitAvatarEvent } from "@/lib/avatars/events";
import { AchievementIcon } from "@/components/icons";

type ToastKind = "success" | "error" | "info" | "reward" | "achievement";
interface Toast { id: number; kind: ToastKind; title: string; body?: string; icon?: string; leaving?: boolean }

const ToastContext = createContext<{ push: (t: Omit<Toast, "id" | "leaving">) => void } | null>(null);
const EXIT_MS = 160;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => {
    setToasts((ts) => ts.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => setToasts((ts) => ts.filter((t) => t.id !== id)), EXIT_MS);
  }, []);
  const push = useCallback((t: Omit<Toast, "id" | "leaving">) => {
    const id = Date.now() + Math.random();
    setToasts((ts) => [...ts.filter((x) => !x.leaving).slice(-3), { ...t, id }]);
  }, []);
  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext value={value}>
      {children}
      {/* Above the mobile tab bar; bottom-right on desktop. Newest sits closest to the edge. */}
      <section aria-label="Notifications" aria-live="polite" aria-relevant="additions" className="pointer-events-none fixed inset-x-0 bottom-[calc(9.75rem+env(safe-area-inset-bottom))] z-(--z-toast) flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6 md:bottom-28 lg:bottom-32">
        {toasts.map((t) => <ToastCard key={t.id} toast={t} onDismiss={dismiss} />)}
      </section>
    </ToastContext>
  );
}

const ICON: Record<Exclude<ToastKind, "achievement">, ReactNode> = {
  success: <CheckCircle2 className="size-5 text-mint-500" />,
  error: <TriangleAlert className="size-5 text-coral-500" />,
  info: <Info className="size-5 text-sky-500" />,
  reward: <span className="grid size-7 place-items-center rounded-full bg-butter-100 font-display text-xs font-bold text-butter-700">XP</span>,
};

/** One toast: auto-dismisses (paused while hovered or focused) and can be swiped away on touch. */
function ToastCard({ toast: t, onDismiss }: { toast: Toast; onDismiss: (id: number) => void }) {
  const [paused, setPaused] = useState(false);
  const remaining = useRef(t.kind === "error" ? 7000 : t.kind === "achievement" ? 6000 : 4500);
  const drag = useRef<{ x: number; dx: number } | null>(null);
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (paused || t.leaving) return;
    const started = performance.now();
    const timer = setTimeout(() => onDismiss(t.id), remaining.current);
    return () => { clearTimeout(timer); remaining.current -= performance.now() - started; };
  }, [paused, t.leaving, t.id, onDismiss]);

  const achievement = t.kind === "achievement";
  return (
    <div ref={el} role={t.kind === "error" ? "alert" : undefined} data-state={t.leaving ? "closed" : "open"}
      onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}
      onPointerDown={(e) => { if (e.pointerType !== "mouse") drag.current = { x: e.clientX, dx: 0 }; }}
      onPointerMove={(e) => {
        if (!drag.current || !el.current) return;
        drag.current.dx = e.clientX - drag.current.x;
        el.current.style.transform = `translateX(${drag.current.dx}px)`;
        el.current.style.opacity = String(1 - Math.min(0.6, Math.abs(drag.current.dx) / 240));
      }}
      onPointerUp={() => {
        if (!drag.current || !el.current) return;
        const { dx } = drag.current;
        drag.current = null;
        if (Math.abs(dx) > 70) { el.current.style.setProperty("--toast-exit", `${Math.sign(dx) * 120}px`); onDismiss(t.id); }
        else { el.current.style.transform = ""; el.current.style.opacity = ""; }
      }}
      className={cn("glass-thick presence-toast pointer-events-auto relative flex w-full max-w-sm touch-pan-y items-start gap-3 rounded-[var(--radius-card)] p-4",
        (t.kind === "reward" || achievement) && "ring-1 ring-butter-300/70")}>
      {t.kind === "achievement" ? (
        <span className="relative grid size-11 shrink-0 place-items-center">
          <span className="grid size-11 animate-[medal_var(--spring-bouncy-dur)_var(--spring-bouncy)_both] place-items-center rounded-2xl bg-gradient-to-br from-butter-100 to-primary-100 text-butter-700 shadow-[inset_0_1px_0_rgb(255_255_255/0.8)]">
            <AchievementIcon name={t.icon ?? "star"} className="size-5" />
          </span>
          <Sparkburst count={10} />
        </span>
      ) : <span className="mt-0.5 shrink-0">{ICON[t.kind]}</span>}
      <div className="min-w-0 flex-1">
        {achievement && <p className="text-caption font-bold text-butter-700 dark:text-butter-300">Achievement unlocked</p>}
        <p className="font-bold text-ink">{t.title}</p>
        {t.body && <p className="text-footnote text-muted">{t.body}</p>}
      </div>
      <button type="button" onClick={() => onDismiss(t.id)} aria-label="Dismiss notification"
        className="-mr-1 -mt-1 grid size-8 shrink-0 place-items-center rounded-full text-muted transition-[background-color,color,transform] duration-(--dur-fast) hover:bg-ink/[0.06] hover:text-ink active:scale-95">
        <X className="size-4" />
      </button>
    </div>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx.push;
}

/**
 * Shows XP and achievement feedback from an RPC reward payload, and lets the companion react.
 * Only server-confirmed rewards reach here, so reactions always match real progress.
 */
export function useRewardToast() {
  const push = useToast();
  return useCallback((r: { xpAwarded?: number; newAchievements?: string[] }, fallback?: string) => {
    if (r.xpAwarded && r.xpAwarded > 0) emitAvatarEvent({ type: "xp", amount: r.xpAwarded });
    if (r.newAchievements?.length) emitAvatarEvent({ type: "achievement" });
    if (r.xpAwarded && r.xpAwarded > 0) push({ kind: "reward", title: `+${r.xpAwarded} XP`, body: fallback });
    else if (fallback) push({ kind: "success", title: fallback });
    for (const a of r.newAchievements ?? []) {
      push({ kind: "achievement", title: a.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()) });
    }
  }, [push]);
}
