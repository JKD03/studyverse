"use client";

import { useState, useTransition } from "react";
import { Button, Field, cn, inputClass } from "@/components/ui/primitives";
import { useRewardToast, useToast } from "@/components/ui/toast";
import { logAttempt } from "@/app/actions/learning";
import { emitAvatarEvent } from "@/lib/avatars/events";

const RESULTS = [
  { value: "solved", label: "Solved", hint: "Accepted by the judge" },
  { value: "solved_with_hints", label: "Solved with hints", hint: "Needed a nudge" },
  { value: "partial", label: "Partial", hint: "Some tests failing" },
  { value: "failed", label: "Couldn't solve", hint: "Stuck — that's fine" },
] as const;

export function AttemptForm({ problemId, revisionId, defaultMinutes }: { problemId: string; revisionId: string | null; defaultMinutes: number }) {
  const [result, setResult] = useState<(typeof RESULTS)[number]["value"]>("solved");
  const [hints, setHints] = useState(0);
  const [viewed, setViewed] = useState(false);
  const [minutes, setMinutes] = useState<string>(String(defaultMinutes));
  const [confidence, setConfidence] = useState<number | null>(null);
  const [notes, setNotes] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();
  const reward = useRewardToast();

  const minutesError = minutes !== "" && (Number(minutes) < 0 || Number(minutes) > 600) ? "Enter 0–600 minutes, or leave it blank." : null;
  const effectiveResult = result === "solved" && (hints > 0 || viewed) ? "solved_with_hints" : result;

  const submit = () => start(async () => {
    const r = await logAttempt({
      problemId, result: effectiveResult, hintsUsed: result === "solved_with_hints" && hints === 0 ? 1 : hints, viewedSolution: viewed,
      durationMinutes: minutes === "" ? null : Math.max(0, Math.min(600, Number(minutes))), confidence, notes: notes.trim() || null, revisionId,
    });
    if (!r.ok) return toast({ kind: "error", title: r.error });
    const d = r.data;
    const msg = d.revision ? (d.revision.outcome === "success" ? "Revision passed — interval extended" : "Logged — we'll bring this back tomorrow")
      : d.independent ? "Independent solve logged" : result === "failed" || result === "partial" ? "Logged — scheduled for revision" : "Attempt logged";
    reward(d, msg);
    // Already-rewarded solves still deserve a small reaction.
    if (!d.xpAwarded && (effectiveResult === "solved" || effectiveResult === "solved_with_hints")) emitAvatarEvent({ type: "problemSolved" });
    setNotes("");
    setHints(0);
    setViewed(false);
  });

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (minutesError) { document.getElementById("mins")?.focus(); return; } submit(); }} className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-bold">How did it go?</legend>
        <div className="grid grid-cols-2 gap-2">
          {RESULTS.map((r) => (
            <label key={r.value} className={cn("cursor-pointer rounded-xl border px-3 py-2.5 transition-[border-color,background-color,transform] duration-(--dur-fast) active:scale-[0.98]",
              "has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
              result === r.value ? "border-secondary-300 bg-secondary-100/70 shadow-[inset_0_0_0_1px_var(--color-secondary-300)] dark:bg-secondary-700/20" : "border-line hover:border-line-strong")}>
              <input type="radio" name="result" value={r.value} checked={result === r.value} onChange={() => setResult(r.value)} className="sr-only" />
              <span className="block text-sm font-bold">{r.label}</span>
              <span className="block text-xs text-muted">{r.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Hints used" htmlFor="hints">
          <input id="hints" type="number" min={0} max={10} value={hints} onChange={(e) => setHints(Math.max(0, Math.min(10, Number(e.target.value) || 0)))} className={inputClass} />
        </Field>
        <Field label="Time (minutes)" htmlFor="mins" error={minutesError}>
          <input id="mins" type="number" inputMode="numeric" min={0} max={600} value={minutes} onChange={(e) => setMinutes(e.target.value)} aria-invalid={!!minutesError} className={inputClass} />
        </Field>
        <Field label="Confidence" htmlFor="conf">
          <select id="conf" value={confidence ?? ""} onChange={(e) => setConfidence(e.target.value ? Number(e.target.value) : null)} className={inputClass}>
            <option value="">—</option>
            {[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} — {["shaky", "unsure", "okay", "solid", "could teach it"][n - 1]}</option>)}
          </select>
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={viewed} onChange={(e) => setViewed(e.target.checked)} className="size-4 accent-[var(--color-primary-500)]" />
        I looked at a solution, editorial or someone else&apos;s code
      </label>
      <Field label="Notes (optional)" htmlFor="anotes" hint="What tripped you up? Which pattern did it turn out to be?">
        <textarea id="anotes" rows={3} value={notes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} className={cn(inputClass, "resize-y")} />
      </Field>
      {effectiveResult !== result && <p className="text-xs text-butter-700">Logged as “solved with hints” because hints or a solution were used — that&apos;s what keeps the competition fair.</p>}
      <Button type="submit" size="lg" pending={pending}>{pending ? "Saving…" : revisionId ? "Log revision attempt" : "Log attempt"}</Button>
    </form>
  );
}
