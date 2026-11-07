"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronUp, CloudOff, Flag, Lightbulb, Timer } from "lucide-react";
import { saveAnswer, submitAssessment } from "@/app/actions/assessments";
import { Markdown } from "@/components/markdown";
import { InlineText } from "./inline-text";
import { Badge, Button, Card, DifficultyBadge, ProgressBar, cn, inputClass } from "@/components/ui/primitives";
import { GlassDialog, GlassTooltip } from "@/components/ui/glass";
import { useRewardToast, useToast } from "@/components/ui/toast";
import { MODES, TYPE_LABEL, isAnswered, type Answer, type Assessment, type AssessmentQuestion } from "@/lib/assessments";

const storageKey = (id: string) => `sv:assess:${id}`;
type SaveState = "saved" | "saving" | "offline";

/**
 * Takes a test. Answers autosave (debounced) and are also kept in localStorage until the server
 * confirms them, so a refresh or a dropped connection never loses work. The server owns the clock.
 */
export function AssessmentRunner({ initial, scope }: { initial: Assessment; scope: string }) {
  const router = useRouter();
  const toast = useToast();
  const reward = useRewardToast();
  const qs = initial.questions;
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [answers, setAnswers] = useState<Record<string, Answer>>(() =>
    Object.fromEntries(qs.map((q) => [q.id, initial.answers[q.id]?.v ?? null])));
  const [flags, setFlags] = useState<Set<string>>(() => new Set(initial.flags));
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [reviewing, setReviewing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [hintsShown, setHintsShown] = useState<Record<string, number>>({});

  const pending = useRef(new Map<string, Answer>());
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const seconds = useRef(new Map<string, number>());
  const submitted = useRef(false);

  const q = qs[index];
  const answeredCount = qs.filter((x) => isAnswered(answers[x.id])).length;

  const persistLocal = useCallback(() => {
    try {
      if (pending.current.size) localStorage.setItem(storageKey(initial.id), JSON.stringify(Object.fromEntries(pending.current)));
      else localStorage.removeItem(storageKey(initial.id));
    } catch { /* storage unavailable */ }
  }, [initial.id]);

  const flush = useCallback(async (qid: string): Promise<boolean> => {
    if (!pending.current.has(qid)) return true;
    const value = pending.current.get(qid) ?? null;
    setSaveState("saving");
    try {
      const r = await saveAnswer(initial.id, qid, value, null, Math.round(seconds.current.get(qid) ?? 0));
      if (!r.ok) {
        if (/submitted|Time's up/.test(r.error)) { router.refresh(); return false; }
        throw new Error(r.error);
      }
      if (pending.current.get(qid) === value) pending.current.delete(qid);
      persistLocal();
      setSaveState(pending.current.size ? "saving" : "saved");
      return true;
    } catch {
      setSaveState("offline");
      return false;
    }
  }, [initial.id, persistLocal, router]);

  const flushAll = useCallback(async () => {
    const ok = await Promise.all([...pending.current.keys()].map((k) => flush(k)));
    return ok.every(Boolean);
  }, [flush]);

  // Restore answers that never reached the server (refresh while offline).
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey(initial.id)) ?? "null") as Record<string, Answer> | null;
      if (saved && Object.keys(saved).length) {
        for (const [k, v] of Object.entries(saved)) pending.current.set(k, v);
        // eslint-disable-next-line react-hooks/set-state-in-effect -- merge locally buffered answers once mounted
        setAnswers((a) => ({ ...a, ...saved }));
        void flushAll();
      }
    } catch { /* storage unavailable */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once on mount
  }, []);

  // Retry while offline, and as soon as the connection comes back.
  useEffect(() => {
    if (saveState !== "offline") return;
    const t = setInterval(() => void flushAll(), 5000);
    const online = () => void flushAll();
    window.addEventListener("online", online);
    return () => { clearInterval(t); window.removeEventListener("online", online); };
  }, [saveState, flushAll]);

  const setAnswer = (qid: string, v: Answer) => {
    setAnswers((a) => ({ ...a, [qid]: v }));
    pending.current.set(qid, v);
    persistLocal();
    setSaveState("saving");
    clearTimeout(timers.current.get(qid));
    timers.current.set(qid, setTimeout(() => void flush(qid), 500));
  };

  const toggleFlag = async (qid: string) => {
    const on = !flags.has(qid);
    setFlags((f) => { const n = new Set(f); if (on) n.add(qid); else n.delete(qid); return n; });
    const r = await saveAnswer(initial.id, qid, null, on, null).catch(() => null);
    if (!r?.ok) setSaveState("offline");
  };

  // Time on each question (sent with the answer; used for pacing insights).
  useEffect(() => {
    const start = performance.now();
    const store = seconds.current;
    const id = q.id;
    return () => { store.set(id, (store.get(id) ?? 0) + (performance.now() - start) / 1000); };
  }, [q.id]);

  const go = (to: number) => {
    if (to < 0 || to >= qs.length) return;
    setDir(to > index ? 1 : -1);
    setIndex(to);
    setReviewing(false);
  };

  const submit = useCallback(async () => {
    if (submitted.current) return;
    submitted.current = true;
    setSubmitting(true);
    await flushAll();
    const r = await submitAssessment(initial.id);
    if (!r.ok) {
      submitted.current = false;
      setSubmitting(false);
      setConfirm(false);
      return toast({ kind: "error", title: r.error });
    }
    try { localStorage.removeItem(storageKey(initial.id)); } catch { /* storage unavailable */ }
    if (!r.data.alreadySubmitted) reward({ xpAwarded: r.data.xpAwarded, newAchievements: r.data.result?.newAchievements ?? [] });
    router.refresh();
  }, [flushAll, initial.id, reward, router, toast]);

  // Server-authoritative countdown: offset the local clock by the server's "now" at load.
  useEffect(() => {
    if (!initial.expiresAt) return;
    const offset = new Date(initial.serverNow).getTime() - Date.now();
    const end = new Date(initial.expiresAt).getTime();
    const tick = () => {
      const left = Math.max(0, Math.round((end - (Date.now() + offset)) / 1000));
      setRemaining(left);
      if (left === 0) void submit();
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [initial.expiresAt, initial.serverNow, submit]);

  // Arrow keys move between questions when focus isn't in a text field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [role=radiogroup], [role=dialog]") || e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === "ArrowRight") go(index + 1);
      if (e.key === "ArrowLeft") go(index - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const unanswered = qs.filter((x) => !isAnswered(answers[x.id]));
  const lowTime = remaining !== null && remaining <= 60;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-primary-500">{MODES[initial.mode].label}</p>
            <h1 className="font-display text-title-2 font-semibold leading-tight">{scope}</h1>
          </div>
          <div className="flex items-center gap-2">
            <SaveIndicator state={saveState} />
            {remaining !== null && (
              <span role="timer" aria-live={lowTime ? "assertive" : "off"}
                className={cn("glass-chip flex items-center gap-1.5 rounded-full px-3 py-1.5 font-display text-title-3 font-semibold tabular-nums", lowTime && "text-coral-500")}>
                <Timer className="size-4" aria-hidden /> {clock(remaining)}
              </span>
            )}
          </div>
        </div>
        <ProgressBar value={answeredCount} max={qs.length} tone="secondary" label={`${answeredCount} of ${qs.length} answered`} />

        {reviewing ? (
          <Card>
            <h2 className="font-display text-title-3 font-semibold">Review before submitting</h2>
            <p className="mt-1 text-sm text-ink-soft">{answeredCount} answered · {unanswered.length} unanswered · {flags.size} flagged</p>
            <ol className="mt-4 grid gap-2 sm:grid-cols-2">
              {qs.map((x, i) => (
                <li key={x.id}>
                  <button type="button" onClick={() => go(i)}
                    className="flex w-full items-start gap-2.5 rounded-xl border border-line px-3 py-2 text-left text-sm transition-colors hover:border-secondary-300 hover:bg-surface-2">
                    <span className="font-bold text-muted">{i + 1}.</span>
                    <span className="line-clamp-2 flex-1">{plain(x.prompt)}</span>
                    {flags.has(x.id) && <Flag className="mt-0.5 size-3.5 shrink-0 text-butter-500" aria-label="Flagged" />}
                    {isAnswered(answers[x.id]) ? <Check className="mt-0.5 size-4 shrink-0 text-mint-500" aria-label="Answered" />
                      : <span className="shrink-0 text-xs font-bold text-coral-500">Unanswered</span>}
                  </button>
                </li>
              ))}
            </ol>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <Button variant="secondary" onClick={() => setReviewing(false)}>Keep working</Button>
              <Button onClick={() => setConfirm(true)}>Submit test</Button>
            </div>
          </Card>
        ) : (
          <Card key={q.id} className={cn("motion-safe:animate-[qslide_200ms_var(--ease-glass)]", dir < 0 && "[--qdir:-1]")}>
            <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-muted">Question {index + 1} of {qs.length}</span>
              <DifficultyBadge difficulty={q.difficulty} />
              <Badge tone="secondary">{TYPE_LABEL[q.type]}</Badge>
              {initial.mode !== "topic" && initial.mode !== "quick" && initial.mode !== "mastery" && <Badge>{q.topicTitle}</Badge>}
            </div>
            <div className="text-[1.05rem] font-semibold text-ink [&_.prose-sv]:text-ink"><Markdown source={q.prompt} /></div>
            {q.context && <div className="mt-3 rounded-2xl bg-surface-2 p-4 text-sm"><Markdown source={q.context} /></div>}
            <div className="mt-5">
              <QuestionInput q={q} value={answers[q.id]} onChange={(v) => setAnswer(q.id, v)} />
            </div>
            {q.hints.length > 0 && (
              <div className="mt-5">
                {(hintsShown[q.id] ?? 0) > 0 && (
                  <ol className="mb-2 space-y-1.5 text-sm text-ink-soft">
                    {q.hints.slice(0, hintsShown[q.id]).map((h, i) => <li key={i} className="rounded-xl bg-butter-100/60 px-3 py-2 dark:bg-butter-700/15">Hint {i + 1}: {h}</li>)}
                  </ol>
                )}
                {(hintsShown[q.id] ?? 0) < q.hints.length && (
                  <Button variant="ghost" size="sm" onClick={() => setHintsShown((h) => ({ ...h, [q.id]: (h[q.id] ?? 0) + 1 }))}>
                    <Lightbulb className="size-4" /> {(hintsShown[q.id] ?? 0) ? "Another hint" : "Show a hint"}
                  </Button>
                )}
              </div>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
              <Button variant="ghost" size="sm" onClick={() => void toggleFlag(q.id)} aria-pressed={flags.has(q.id)}
                className={cn(flags.has(q.id) && "text-butter-700")}>
                <Flag className="size-4" /> {flags.has(q.id) ? "Flagged" : "Flag for review"}
              </Button>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" onClick={() => go(index - 1)} disabled={index === 0}><ArrowLeft className="size-4" /> Previous</Button>
                {index < qs.length - 1
                  ? <Button size="sm" onClick={() => go(index + 1)}>Next <ArrowRight className="size-4" /></Button>
                  : <Button size="sm" onClick={() => setReviewing(true)}>Review answers</Button>}
              </div>
            </div>
          </Card>
        )}
      </div>

      <aside className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <Card>
          <p className="mb-3 text-sm font-bold text-muted">Questions</p>
          <ol className="grid grid-cols-6 gap-1.5 lg:grid-cols-5">
            {qs.map((x, i) => {
              const done = isAnswered(answers[x.id]);
              return (
                <li key={x.id}>
                  <button type="button" onClick={() => go(i)} aria-current={i === index && !reviewing ? "step" : undefined}
                    aria-label={`Question ${i + 1}${done ? ", answered" : ""}${flags.has(x.id) ? ", flagged" : ""}`}
                    className={cn("relative grid aspect-square w-full place-items-center rounded-xl text-sm font-bold transition-[background-color,box-shadow,color] duration-150",
                      done ? "bg-secondary-100 text-secondary-700 dark:bg-secondary-700/30 dark:text-secondary-100" : "bg-surface-2 text-muted hover:text-ink",
                      i === index && !reviewing && "ring-2 ring-primary-300")}>
                    {i + 1}
                    {flags.has(x.id) && <span aria-hidden className="absolute right-1 top-1 size-1.5 rounded-full bg-butter-500" />}
                  </button>
                </li>
              );
            })}
          </ol>
          <Button className="mt-4 w-full" variant={answeredCount === qs.length ? "primary" : "secondary"} onClick={() => setReviewing(true)}>
            Review &amp; submit
          </Button>
        </Card>
        <Card className="text-sm text-ink-soft">
          <p>Answers save as you go. You can leave and come back to {initial.timeLimitSeconds ? "this attempt until the timer ends" : "this attempt any time"}.</p>
          {!MODES[initial.mode].counts && <p className="mt-2">This is practice: it doesn&apos;t change your topic score.</p>}
        </Card>
      </aside>

      <GlassDialog open={confirm} onClose={() => setConfirm(false)} dismissible={!submitting} title="Submit this test?"
        description={<>
          {unanswered.length > 0
            ? <p>{unanswered.length === 1 ? "1 question is" : `${unanswered.length} questions are`} unanswered and will be marked wrong.</p>
            : <p>Every question is answered.</p>}
          {flags.size > 0 && <p className="mt-1">{flags.size} flagged for review.</p>}
          <p className="mt-1">You&apos;ll see explanations straight after.</p>
        </>}
        actions={<>
          <Button variant="secondary" onClick={() => setConfirm(false)} disabled={submitting}>Keep working</Button>
          <Button onClick={() => void submit()} pending={submitting} data-autofocus>{submitting ? "Scoring…" : "Submit"}</Button>
        </>} />
    </div>
  );
}

function SaveIndicator({ state }: { state: SaveState }) {
  if (state === "offline") {
    return (
      <GlassTooltip tip="Saved on this device. Retrying every few seconds.">
        <span role="status" tabIndex={0} className="flex items-center gap-1 rounded-full bg-coral-100 px-2.5 py-1 text-xs font-bold text-coral-500"><CloudOff className="size-3.5" /> Offline</span>
      </GlassTooltip>
    );
  }
  return <span role="status" className="text-xs font-bold text-muted">{state === "saving" ? "Saving…" : "All answers saved"}</span>;
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const plain = (md: string) => md.replace(/[`*_#>]/g, "").slice(0, 140);

/** One input per question format. Native controls keep keyboard and screen-reader behaviour for free. */
export function QuestionInput({ q, value, onChange }: { q: AssessmentQuestion; value: Answer; onChange: (v: Answer) => void }) {
  const name = `q-${q.id}`;
  const optionClass = "flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-surface px-4 py-3 transition-[border-color,background-color,transform] duration-150 hover:border-secondary-300 active:scale-[0.99] has-[:checked]:border-primary-300 has-[:checked]:bg-primary-50 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring dark:has-[:checked]:bg-primary-700/15";
  switch (q.type) {
    case "single":
      return (
        <div role="radiogroup" aria-label="Answer options" className="grid gap-2">
          {q.options.map((o, i) => (
            <label key={i} className={optionClass}>
              <input type="radio" name={name} className="mt-[0.3rem] size-4 shrink-0 accent-primary-500" checked={value === i} onChange={() => onChange(i)} />
              <span className="min-w-0 flex-1 text-[0.95rem] leading-relaxed text-ink-soft"><InlineText text={o} /></span>
            </label>
          ))}
        </div>
      );
    case "multi": {
      const chosen = Array.isArray(value) ? value : [];
      return (
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm text-muted">Select every correct option.</legend>
          {q.options.map((o, i) => (
            <label key={i} className={optionClass}>
              <input type="checkbox" className="mt-[0.3rem] size-4 shrink-0 accent-primary-500" checked={chosen.includes(i)}
                onChange={(e) => onChange(e.target.checked ? [...chosen, i].sort((a, b) => a - b) : chosen.filter((x) => x !== i))} />
              <span className="min-w-0 flex-1 text-[0.95rem] leading-relaxed text-ink-soft"><InlineText text={o} /></span>
            </label>
          ))}
        </fieldset>
      );
    }
    case "numeric":
      return <NumericInput key={q.id} value={typeof value === "number" ? value : null} onChange={onChange} />;
    case "text":
      return (
        <label className="block">
          <span className="mb-1.5 block text-sm text-muted">Short answer (a word or phrase)</span>
          <input className={inputClass} maxLength={200} value={typeof value === "string" ? value : ""} onChange={(e) => onChange(e.target.value)} autoComplete="off" />
        </label>
      );
    case "order":
      return <OrderInput q={q} value={Array.isArray(value) ? value : null} onChange={onChange} />;
    case "open": {
      const text = typeof value === "string" ? value : "";
      const words = text.trim() ? text.trim().split(/\s+/).length : 0;
      return (
        <label className="block">
          <span className="mb-1.5 block text-sm text-muted">Write your answer. After submitting you&apos;ll compare it with a model answer and rubric.</span>
          <textarea className={cn(inputClass, "min-h-56 resize-y py-3 leading-relaxed")} maxLength={6000} value={text} onChange={(e) => onChange(e.target.value)} />
          <span className="mt-1 block text-right text-xs text-muted">{words} words</span>
        </label>
      );
    }
  }
}

function NumericInput({ value, onChange }: { value: number | null; onChange: (v: Answer) => void }) {
  const [raw, setRaw] = useState(value === null ? "" : String(value));
  const invalid = raw.trim() !== "" && !Number.isFinite(Number(raw));
  return (
    <label className="block max-w-xs">
      <span className="mb-1.5 block text-sm text-muted">Enter a number</span>
      <input className={cn(inputClass, invalid && "border-coral-500")} inputMode="decimal" value={raw} aria-invalid={invalid}
        aria-describedby={invalid ? "num-err" : undefined}
        onChange={(e) => {
          setRaw(e.target.value);
          const n = Number(e.target.value);
          if (e.target.value.trim() === "") onChange(null);
          else if (Number.isFinite(n)) onChange(n);
        }} />
      {invalid && <span id="num-err" className="mt-1 block text-xs font-bold text-coral-500">That isn&apos;t a number yet.</span>}
    </label>
  );
}

/** Reorder with buttons (keyboard and touch friendly); the list itself is the answer. */
function OrderInput({ q, value, onChange }: { q: AssessmentQuestion; value: number[] | null; onChange: (v: Answer) => void }) {
  const order = useMemo(() => value ?? q.options.map((_, i) => i), [value, q.options]);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length) return;
    const next = [...order];
    [next[from], next[to]] = [next[to], next[from]];
    onChange(next);
  };
  return (
    <div>
      <p className="mb-2 text-sm text-muted">Move the steps into the right order, first at the top.</p>
      <ol className="grid gap-2">
        {order.map((opt, i) => (
          <li key={opt} className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-3 py-2.5 transition-transform duration-150">
            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-secondary-100 text-sm font-bold text-secondary-700 dark:bg-secondary-700/30 dark:text-secondary-100">{i + 1}</span>
            <span className="min-w-0 flex-1 text-[0.95rem]">{q.options[opt]}</span>
            <span className="flex gap-1">
              <Button variant="secondary" size="sm" className="size-9 px-0" aria-label={`Move "${q.options[opt]}" up`} disabled={i === 0} onClick={() => move(i, i - 1)}><ChevronUp className="size-5" strokeWidth={2.5} /></Button>
              <Button variant="secondary" size="sm" className="size-9 px-0" aria-label={`Move "${q.options[opt]}" down`} disabled={i === order.length - 1} onClick={() => move(i, i + 1)}><ChevronDown className="size-5" strokeWidth={2.5} /></Button>
            </span>
          </li>
        ))}
      </ol>
      {!value && <Button variant="secondary" size="sm" className="mt-3" onClick={() => onChange(order)}>This order is right</Button>}
    </div>
  );
}
