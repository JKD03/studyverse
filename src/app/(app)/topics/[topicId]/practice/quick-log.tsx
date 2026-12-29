"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Check, ChevronDown, Lightbulb, NotebookPen, Trophy, Undo2 } from "lucide-react";
import { cn } from "@/components/ui/primitives";
import { useRewardToast, useToast } from "@/components/ui/toast";
import { logAttempt, unmarkProblem } from "@/app/actions/learning";
import { emitAvatarEvent } from "@/lib/avatars/events";

type Kind = "solo" | "hints";

/**
 * One-step logging for the practice list: hover (or tap) "Log attempt" and pick how it went.
 * "Solved solo" logs a clean solve; "Solved with hints" logs one hint. Anything more detailed
 * (time, confidence, notes, partial or failed attempts) lives on the problem's own page.
 *
 * With `check` the trigger is a tick box instead (Striver's sheet): it opens on press only, so moving
 * down a long list doesn't flash menus, and shows a tick once the problem has been solved.
 */
export function QuickLog({ problemId, title, revisionId, className, check, solved }: {
  problemId: string; title: string; revisionId: string | null; className?: string; solved?: boolean; check?: { done: boolean };
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<Kind | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const toast = useToast();
  const reward = useRewardToast();
  const router = useRouter();

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open]);

  const log = (kind: Kind) => {
    setBusy(kind);
    start(async () => {
      const r = await logAttempt({
        problemId, result: kind === "solo" ? "solved" : "solved_with_hints", hintsUsed: kind === "solo" ? 0 : 1, viewedSolution: false,
        durationMinutes: null, confidence: null, notes: null, revisionId,
      });
      setBusy(null);
      if (!r.ok) return toast({ kind: "error", title: r.error });
      const d = r.data;
      const msg = d.revision ? (d.revision.outcome === "success" ? "Revision passed — interval extended" : "Logged — we'll bring this back tomorrow")
        : kind === "solo" ? `Solved solo: ${title}` : `Solved with hints: ${title}`;
      reward(d, msg);
      // Already-rewarded solves still get a small reaction from the companion.
      if (!d.xpAwarded) emitAvatarEvent({ type: "problemSolved" });
      setOpen(false);
      (document.activeElement as HTMLElement | null)?.blur();
      router.refresh();
    });
  };

  const item = "flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-bold transition-colors disabled:opacity-60 pointer-coarse:py-3";
  return (
    <div ref={root} className={cn("group/log relative", className)} data-testid={`quick-log-${problemId}`}>
      {check ? (
        <button type="button" aria-haspopup="true" aria-expanded={open} aria-controls={menuId} aria-busy={pending || undefined} onClick={() => setOpen((o) => !o)}
          aria-label={check.done ? `${title}: solved. Log another attempt or unmark` : `Log ${title} as solved`}
          className="relative grid size-6 place-items-center after:absolute after:-inset-2.5">
          <TickBox on={check.done} busy={pending} />
        </button>
      ) : <button type="button" aria-haspopup="true" aria-expanded={open} aria-controls={menuId} onClick={() => setOpen((o) => !o)}
        className={cn("inline-flex items-center gap-1 drop rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors pointer-coarse:py-2",
          open && "bg-primary-100 dark:bg-primary-700/30")}>
        {pending ? "Saving…" : "Log attempt"}<ChevronDown className="size-3.5 transition-transform group-hover/log:rotate-180" aria-hidden />
      </button>}
      {/* pt-1.5 bridges the gap so moving the pointer down onto the options keeps them open. */}
      <div id={menuId} role="group" aria-label={`Log an attempt at ${title}`}
        className={cn("absolute top-full z-(--z-raised) w-56 pt-1.5 transition-[opacity,translate] duration-(--dur-fast) ease-out",
          check ? "-left-1.5" : "right-0", open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-1 opacity-0",
          !check && "pointer-fine:group-hover/log:visible pointer-fine:group-hover/log:translate-y-0 pointer-fine:group-hover/log:opacity-100",
          !check && "group-focus-within/log:visible group-focus-within/log:translate-y-0 group-focus-within/log:opacity-100")}>
        <div className="glass-thick rounded-[var(--radius-menu)] p-1.5">
          <button type="button" disabled={pending} onClick={() => log("solo")} className={cn(item, "hover:bg-mint-100/80 dark:hover:bg-mint-700/20")}>
            <Trophy className="size-4 shrink-0 text-mint-700 dark:text-mint-300" aria-hidden />
            <span>{busy === "solo" ? "Saving…" : "Solved solo"}<span className="block text-xs font-medium text-muted">No hints, no peeking</span></span>
          </button>
          <button type="button" disabled={pending} onClick={() => log("hints")} className={cn(item, "hover:bg-butter-100/80 dark:hover:bg-butter-700/20")}>
            <Lightbulb className="size-4 shrink-0 text-butter-700 dark:text-butter-300" aria-hidden />
            <span>{busy === "hints" ? "Saving…" : "Solved with hints"}<span className="block text-xs font-medium text-muted">Needed a nudge</span></span>
          </button>
          {(check?.done || solved) && <UnmarkButton problemId={problemId} className={item} onDone={() => setOpen(false)} disabled={pending} />}
          <Link href={`/problems/${problemId}`} className={cn(item, "font-semibold text-ink-soft hover:bg-ink/[0.05] hover:text-ink")}>
            <NotebookPen className="size-4 shrink-0 text-primary-500" aria-hidden />Log with details
          </Link>
        </div>
      </div>
    </div>
  );
}

export function UnmarkButton({ problemId, onDone, disabled, className }: {
  problemId: string; onDone?: () => void; disabled?: boolean; className?: string;
}) {
  const [pending, start] = useTransition();
  const toast = useToast();
  const router = useRouter();
  const unmark = () => start(async () => {
    const result = await unmarkProblem(problemId);
    if (!result.ok) return toast({ kind: "error", title: result.error });
    toast({ kind: "success", title: "Marked unsolved", body: "Your attempts and earned XP are saved." });
    onDone?.();
    router.refresh();
  });

  return (
    <button type="button" disabled={disabled || pending} onClick={unmark}
      className={cn("inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold hover:bg-ink/5", className)}>
      <Undo2 aria-hidden className="size-4" />{pending ? "Updating…" : "Mark as unsolved"}
    </button>
  );
}

/** The round tick used across the roadmap. Decorative: the control around it says what it means. */
export function TickBox({ on, busy }: { on: boolean; busy?: boolean }) {
  return (
    <span aria-hidden className={cn("grid size-[1.375rem] shrink-0 place-items-center rounded-lg border transition-colors duration-(--dur-fast)",
      on ? "border-mint-500 bg-mint-500 text-white" : "border-line-strong bg-surface/60", busy && "animate-pulse")}>
      {on && <Check className="size-3.5" strokeWidth={3} />}
    </span>
  );
}
