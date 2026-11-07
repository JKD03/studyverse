"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, CardTitle, Field, cn, inputClass } from "@/components/ui/primitives";
import { useRewardToast, useToast } from "@/components/ui/toast";
import { completeMock, reviewMock } from "@/app/actions/activity";

type Criterion = { key: string; label: string; anchor: string };

export function MockRunner({ mock, rubric }: { mock: { id: string; kind: string; startedAt: string; limit: number; problemCount: number }; rubric: Criterion[] }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- timer runs on the client only
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const end = new Date(mock.startedAt).getTime() + mock.limit * 60_000;
  const left = Math.max(0, end - now);
  const over = now > 0 && now > end;
  const mm = String(Math.floor(left / 60_000)).padStart(2, "0");
  const ss = String(Math.floor((left % 60_000) / 1000)).padStart(2, "0");

  return (
    <div className="space-y-5 lg:sticky lg:top-6">
      <Card className={over ? "border-coral-500" : undefined}>
        <p className="text-sm font-bold text-muted">Time remaining</p>
        <p className={cn("font-display text-5xl font-semibold tabular-nums", over && "text-coral-500")}>{now ? (over ? "Time!" : `${mm}:${ss}`) : "--:--"}</p>
        <p className="mt-1 text-xs text-muted">Timed by the server from when you started. Finish when you&apos;re done or time runs out.</p>
      </Card>
      <Card>
        <CardTitle>Score yourself</CardTitle>
        <RubricForm mode="self" mockId={mock.id} rubric={rubric} problemCount={mock.kind === "dsa" ? mock.problemCount : 0} />
      </Card>
    </div>
  );
}

export function RubricForm({ mode, mockId, rubric, problemCount = 0 }: { mode: "self" | "review"; mockId: string; rubric: Criterion[]; problemCount?: number }) {
  const [scores, setScores] = useState<Record<string, number>>({});
  const [solved, setSolved] = useState(0);
  const [notes, setNotes] = useState("");
  const [pending, start] = useTransition();
  const toast = useToast();
  const reward = useRewardToast();
  const router = useRouter();
  const complete = rubric.every((c) => scores[c.key]);

  const submit = () => start(async () => {
    const r = mode === "self" ? await completeMock(mockId, scores, problemCount ? solved : null, notes) : await reviewMock(mockId, scores, notes);
    if (!r.ok) return toast({ kind: "error", title: r.error });
    if (mode === "self") {
      const d = r.data as { scorePct: number; xpAwarded: number; newAchievements: string[] };
      reward(d, `Mock complete — ${d.scorePct}%`);
    } else {
      reward(r.data as { xpAwarded: number }, "Review submitted — thank you!");
    }
    router.refresh();
  });

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4">
      {rubric.map((c) => (
        <fieldset key={c.key}>
          <legend className="text-sm font-bold">{c.label}</legend>
          <p className="mb-1.5 text-xs text-muted">{c.anchor}</p>
          <div className="flex gap-1.5" role="radiogroup" aria-label={c.label}>
            {[1, 2, 3, 4].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={scores[c.key] === n} onClick={() => setScores((s) => ({ ...s, [c.key]: n }))}
                className={cn("h-9 flex-1 rounded-lg border text-sm font-bold", scores[c.key] === n ? "border-secondary-300 bg-secondary-100 text-secondary-700 dark:bg-secondary-700/25 dark:text-secondary-100" : "border-line")}>{n}</button>
            ))}
          </div>
        </fieldset>
      ))}
      {problemCount > 0 && (
        <Field label="Problems fully solved" htmlFor="solved">
          <select id="solved" value={solved} onChange={(e) => setSolved(Number(e.target.value))} className={inputClass}>
            {Array.from({ length: problemCount + 1 }, (_, i) => <option key={i} value={i}>{i} of {problemCount}</option>)}
          </select>
        </Field>
      )}
      <Field label={mode === "self" ? "Notes to self" : "Feedback for your partner"} htmlFor="mnotes" hint={mode === "review" ? "One thing that went well, the most important thing to change, and a practice task." : undefined}>
        <textarea id="mnotes" rows={4} maxLength={4000} value={notes} onChange={(e) => setNotes(e.target.value)} className={cn(inputClass, "resize-y text-sm")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" pending={pending} disabled={!complete}>{pending ? "Saving…" : mode === "self" ? "Finish mock" : "Submit review"}</Button>
    </form>
  );
}
