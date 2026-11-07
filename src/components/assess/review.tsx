"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Flag, RotateCcw, X } from "lucide-react";
import { rateOpenAnswer, startAssessment } from "@/app/actions/assessments";
import { Markdown } from "@/components/markdown";
import { InlineText } from "./inline-text";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { Badge, Button, Card, CardTitle, DifficultyBadge, ProgressBar, cn } from "@/components/ui/primitives";
import { GlassSegmentedControl } from "@/components/ui/glass";
import { useToast } from "@/components/ui/toast";
import { MODES, isAnswered, type Answer, type Assessment, type AssessmentQuestion } from "@/lib/assessments";
import type { Recommendation } from "@/lib/recommend";

type Filter = "all" | "missed" | "flagged" | "written";

export function AssessmentReview({ a, scope, recommendations, topicTitles, backHref }: {
  a: Assessment; scope: string; recommendations: Recommendation[]; topicTitles: Record<string, string>; backHref: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [filter, setFilter] = useState<Filter>("all");
  const [retrying, startRetry] = useTransition();
  const result = a.result;
  const pct = a.scorePct ?? 0;
  const minutes = a.submittedAt ? Math.max(1, Math.round((new Date(a.submittedAt).getTime() - new Date(a.startedAt).getTime()) / 60000)) : null;

  const shown = useMemo(() => a.questions.map((q, i) => ({ q, i })).filter(({ q }) => {
    if (filter === "missed") return q.outcome?.correct === false;
    if (filter === "flagged") return a.flags.includes(q.id);
    if (filter === "written") return q.type === "open";
    return true;
  }), [a, filter]);

  const retry = () => startRetry(async () => {
    const r = await startAssessment({ mode: a.mode, topicId: a.topicId, trackId: a.trackId, count: a.mode === "timed" || a.mode === "track" || a.mode === "mixed" ? a.questions.length : null,
      minutes: a.timeLimitSeconds ? Math.round(a.timeLimitSeconds / 60) : null, seed: null });
    if (!r.ok) return toast({ kind: "error", title: r.error });
    router.push(`/assess/${r.data.id}`);
  });

  const missed = a.questions.filter((q) => q.outcome?.correct === false).length;
  const written = a.questions.filter((q) => q.type === "open").length;

  return (
    <div className="space-y-5">
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-6">
          <div className={cn("grid size-28 shrink-0 place-items-center rounded-full text-center", result?.passed ? "bg-mint-100 dark:bg-mint-700/20" : "bg-butter-100 dark:bg-butter-700/15")}>
            {a.graded ? (
              <div>
                <p className="font-display text-4xl font-semibold tabular-nums"><AnimatedNumber value={pct} format={(n) => `${n}%`} /></p>
                <p className="text-xs font-bold text-muted">{a.correct}/{a.graded} right</p>
              </div>
            ) : <p className="px-3 text-sm font-bold text-ink-soft">Written answers only</p>}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-primary-500">{MODES[a.mode].label} · {scope}</p>
            <h1 className="font-display text-title-1 font-semibold leading-tight">
              {!a.graded ? "Submitted for self-review" : result?.passed ? "Passed" : "Not passed yet"}
            </h1>
            <p className="mt-1 text-sm text-ink-soft">
              {a.graded ? `Pass mark ${result?.passPct ?? 70}%. ` : ""}
              {minutes ? `Took ${minutes} min. ` : ""}
              {a.xpAwarded > 0 ? `+${a.xpAwarded} XP awarded.` : MODES[a.mode].counts ? "No new XP this time (pass bonuses are once per topic)." : "Practice only, no XP."}
              {result?.reviewsAdvanced ? ` ${result.reviewsAdvanced} review${result.reviewsAdvanced === 1 ? "" : "s"} moved forward.` : ""}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button onClick={retry} pending={retrying} disabled={a.mode === "revision"}><RotateCcw className="size-4" /> Retry with new questions</Button>
              <Link href={backHref} className="inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[0.95rem] font-semibold text-ink-soft transition-colors hover:bg-surface-2 hover:text-ink">
                Back <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card>
          <CardTitle>What to do next</CardTitle>
          {recommendations.length === 0 ? <p className="text-sm text-muted">Nothing urgent. Keep going with your roadmap.</p> : (
            <ol className="space-y-3">
              {recommendations.map((r) => (
                <li key={r.title}>
                  <Link href={r.href} className="group block rounded-2xl border border-line p-3.5 transition-[border-color,background-color] duration-150 hover:border-secondary-300 hover:bg-surface-2">
                    <p className="flex items-center justify-between gap-2 font-bold">{r.title}<ArrowRight className="size-4 text-muted transition-transform duration-150 group-hover:translate-x-0.5" /></p>
                    <p className="mt-1 text-xs text-muted">Because: {r.because.join(" · ")}</p>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <Card>
          <CardTitle>Breakdown</CardTitle>
          <ul className="space-y-3">
            {Object.entries(result?.byTopic ?? {}).map(([t, v]) => (
              <li key={t}>
                <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">{topicTitles[t] ?? t}</span><span className="text-muted">{v.correct}/{v.graded}</span></div>
                <ProgressBar value={v.correct} max={v.graded} tone={v.correct / v.graded >= 0.7 ? "mint" : "butter"} label={`${topicTitles[t] ?? t} score`} />
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4 text-xs">
            {(["easy", "medium", "hard"] as const).map((d) => result?.byDifficulty[d] && (
              <span key={d} className="rounded-full bg-surface-2 px-2.5 py-1 font-bold">{d}: {result.byDifficulty[d]!.correct}/{result.byDifficulty[d]!.graded}</span>
            ))}
          </div>
        </Card>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-title-3 font-semibold">Answers and explanations</h2>
        <GlassSegmentedControl label="Show" size="sm" value={filter} onChange={setFilter} options={[
          { value: "all", label: `All ${a.questions.length}` },
          { value: "missed", label: `Missed ${missed}` },
          { value: "flagged", label: `Flagged ${a.flags.length}` },
          ...(written ? [{ value: "written" as const, label: `Written ${written}` }] : []),
        ]} />
      </div>
      {shown.length === 0 ? <p className="text-sm text-muted">Nothing here.</p> : (
        <ol className="space-y-4">
          {shown.map(({ q, i }) => <ReviewItem key={q.id} q={q} n={i + 1} answer={a.answers[q.id]?.v ?? null} flagged={a.flags.includes(q.id)} assessmentId={a.id} />)}
        </ol>
      )}
    </div>
  );
}

function ReviewItem({ q, n, answer, flagged, assessmentId }: { q: AssessmentQuestion; n: number; answer: Answer; flagged: boolean; assessmentId: string }) {
  const key = q.key;
  const ok = q.outcome?.correct;
  return (
    <li>
      <Card className={cn(ok === false && "border-coral-100 dark:border-coral-500/30")}>
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-muted">{n}.</span>
          {ok === true && <Badge tone="mint"><Check className="size-3" /> Correct</Badge>}
          {ok === false && <Badge tone="coral"><X className="size-3" /> {isAnswered(answer) ? "Incorrect" : "Unanswered"}</Badge>}
          {ok == null && <Badge tone="secondary">Self-review</Badge>}
          <DifficultyBadge difficulty={q.difficulty} />
          <Badge>{q.topicTitle}</Badge>
          {flagged && <Flag className="size-3.5 text-butter-500" aria-label="Flagged" />}
        </div>
        <div className="font-semibold"><Markdown source={q.prompt} /></div>
        {q.context && <div className="mt-2 rounded-2xl bg-surface-2 p-3 text-sm"><Markdown source={q.context} /></div>}
        <div className="mt-3">{key && <AnswerDetail q={q} answer={answer} />}</div>
        {key && q.type !== "open" && (
          <div className="mt-3 rounded-2xl bg-secondary-50 p-3 text-sm dark:bg-secondary-700/15">
            <p className="font-bold text-secondary-700 dark:text-secondary-100">Why</p>
            <Markdown source={key.explanation} />
          </div>
        )}
        {key && q.type === "open" && <OpenReview q={q} assessmentId={assessmentId} />}
        {q.hints.length > 0 && <details className="mt-3 text-sm text-muted"><summary className="cursor-pointer font-bold">Hints</summary><ol className="mt-1 list-decimal pl-5">{q.hints.map((h, i) => <li key={i}>{h}</li>)}</ol></details>}
      </Card>
    </li>
  );
}

function AnswerDetail({ q, answer }: { q: AssessmentQuestion; answer: Answer }) {
  const k = q.key!.answer;
  const notes = q.key!.optionNotes;
  if (q.type === "single" || q.type === "multi") {
    const right = q.type === "single" ? [k.index] : (k.indices ?? []);
    const chosen = q.type === "single" ? [answer] : Array.isArray(answer) ? answer : [];
    return (
      <ul className="grid gap-1.5">
        {q.options.map((o, i) => {
          const isRight = right.includes(i);
          const picked = chosen.includes(i);
          return (
            <li key={i} className={cn("rounded-xl border px-3 py-2 text-sm",
              isRight ? "border-mint-300 bg-mint-100/60 dark:bg-mint-700/15" : picked ? "border-coral-100 bg-coral-100/50 dark:bg-coral-500/10" : "border-line")}>
              <div className="flex items-start gap-2">
                {isRight ? <Check className="mt-0.5 size-4 shrink-0 text-mint-500" aria-label="Correct option" /> : picked ? <X className="mt-0.5 size-4 shrink-0 text-coral-500" aria-label="Your choice" /> : <span className="size-4 shrink-0" />}
                <div className="min-w-0 flex-1"><InlineText text={o} />{picked && !isRight && <span className="ml-2 text-xs font-bold text-coral-500">Your answer</span>}</div>
              </div>
              {notes[i] && (isRight || picked) && <p className="mt-1 pl-6 text-xs text-ink-soft">{notes[i]}</p>}
            </li>
          );
        })}
      </ul>
    );
  }
  if (q.type === "order") {
    const correct = k.order ?? [];
    const mine = Array.isArray(answer) ? answer : [];
    return (
      <div className="grid gap-3 text-sm sm:grid-cols-2">
        <div><p className="mb-1 font-bold text-muted">Your order</p><ol className="list-decimal space-y-0.5 pl-5">{mine.length ? mine.map((i) => <li key={i}>{q.options[i]}</li>) : <li className="list-none text-muted">Not answered</li>}</ol></div>
        <div><p className="mb-1 font-bold text-mint-700">Correct order</p><ol className="list-decimal space-y-0.5 pl-5">{correct.map((i) => <li key={i}>{q.options[i]}</li>)}</ol></div>
      </div>
    );
  }
  if (q.type === "numeric" || q.type === "text") {
    const expected = q.type === "numeric" ? `${k.value}${k.tolerance ? ` (±${k.tolerance})` : ""}` : (k.accept ?? []).join(" / ");
    return (
      <p className="text-sm"><span className="text-muted">Your answer:</span> <strong>{isAnswered(answer) ? String(answer) : "Not answered"}</strong>
        <span className="ml-3 text-muted">Accepted:</span> <strong className="text-mint-700">{expected}</strong></p>
    );
  }
  return (
    <div className="text-sm">
      <p className="mb-1 font-bold text-muted">Your answer</p>
      <p className="whitespace-pre-wrap rounded-2xl bg-surface-2 p-3">{typeof answer === "string" && answer.trim() ? answer : "Not answered"}</p>
    </div>
  );
}

/** Compare a written answer with the model answer, tick the rubric points covered, save the self-score. */
function OpenReview({ q, assessmentId }: { q: AssessmentQuestion; assessmentId: string }) {
  const rubric = q.key!.rubric;
  const toast = useToast();
  const [ticked, setTicked] = useState<Set<number>>(() => new Set());
  const [saved, setSaved] = useState<number | null>(q.outcome?.selfScore ?? null);
  const [pending, start] = useTransition();
  const save = () => start(async () => {
    const r = await rateOpenAnswer(assessmentId, q.id, ticked.size);
    if (!r.ok) return toast({ kind: "error", title: r.error });
    setSaved(ticked.size);
  });
  return (
    <div className="mt-3 grid gap-3 lg:grid-cols-2">
      <div className="rounded-2xl bg-secondary-50 p-3 text-sm dark:bg-secondary-700/15">
        <p className="font-bold text-secondary-700 dark:text-secondary-100">Model answer</p>
        <Markdown source={q.key!.modelAnswer ?? q.key!.explanation} />
      </div>
      <fieldset className="rounded-2xl border border-line p-3 text-sm">
        <legend className="px-1 font-bold">Rubric: tick what your answer covered</legend>
        <ul className="space-y-1.5">
          {rubric.map((r, i) => (
            <li key={i}>
              <label className="flex cursor-pointer items-start gap-2">
                <input type="checkbox" className="mt-1 accent-primary-500" checked={ticked.has(i)} disabled={saved !== null}
                  onChange={(e) => setTicked((s) => { const n = new Set(s); if (e.target.checked) n.add(i); else n.delete(i); return n; })} />
                <span>{r}</span>
              </label>
            </li>
          ))}
        </ul>
        {saved !== null
          ? <p className="mt-3 font-bold text-mint-700">Self-review saved: {saved}/{rubric.length}{saved * 2 < rubric.length ? ". It's in your revision queue." : "."}</p>
          : <Button size="sm" className="mt-3" onClick={save} pending={pending}>Save self-review ({ticked.size}/{rubric.length})</Button>}
      </fieldset>
    </div>
  );
}
