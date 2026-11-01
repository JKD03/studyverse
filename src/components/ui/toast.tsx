"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { CheckCircle2, Info, Sparkles, TriangleAlert, X } from "lucide-react";
import { cn } from "./primitives";

type ToastKind = "success" | "error" | "info" | "reward";
interface Toast { id: number; kind: ToastKind; title: string; body?: string }

const ToastContext = createContext<{ push: (t: Omit<Toast, "id">) => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setToasts((ts) => ts.filter((t) => t.id !== id)), []);
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = Date.now() + Math.random();
    setToasts((ts) => [...ts.slice(-3), { ...t, id }]);
    setTimeout(() => dismiss(id), t.kind === "error" ? 7000 : 4500);
  }, [dismiss]);
  const value = useMemo(() => ({ push }), [push]);

  const icon = { success: <CheckCircle2 className="size-5 text-mint-500" />, error: <TriangleAlert className="size-5 text-coral-500" />,
    info: <Info className="size-5 text-sky-500" />, reward: <Sparkles className="size-5 text-butter-500" /> };

  return (
    <ToastContext value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6">
        {toasts.map((t) => (
          <div key={t.id} role={t.kind === "error" ? "alert" : "status"}
            className={cn("pointer-events-auto flex w-full max-w-sm animate-pop items-start gap-3 rounded-2xl border bg-surface p-3.5 shadow-lift",
              t.kind === "reward" ? "border-butter-300" : "border-line")}>
            {icon[t.kind]}
            <div className="min-w-0 flex-1">
              <p className="font-bold text-ink">{t.title}</p>
              {t.body && <p className="text-sm text-muted">{t.body}</p>}
            </div>
            <button type="button" onClick={() => dismiss(t.id)} className="rounded-full p-1 text-muted hover:bg-surface-2" aria-label="Dismiss">
              <X className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx.push;
}

/** Shows XP and achievement feedback from an RPC reward payload. */
export function useRewardToast() {
  const push = useToast();
  return useCallback((r: { xpAwarded?: number; newAchievements?: string[] }, fallback?: string) => {
    if (r.xpAwarded && r.xpAwarded > 0) push({ kind: "reward", title: `+${r.xpAwarded} XP`, body: fallback });
    else if (fallback) push({ kind: "success", title: fallback });
    for (const a of r.newAchievements ?? []) {
      push({ kind: "reward", title: "Achievement unlocked!", body: a.replace(/_/g, " ") });
    }
  }, [push]);
}
