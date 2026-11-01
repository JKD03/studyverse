"use client";
import { nowMs } from "@/lib/clock";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { Badge, Button, Card, cn } from "@/components/ui/primitives";
import { useRewardToast, useToast } from "@/components/ui/toast";
import { submitQuiz, type QuizResult } from "@/app/actions/learning";
import type { QuizQuestion } from "@/lib/types";

const KIND_LABEL: Record<string, string> = {
  concept: "Concept", complexity: "Complexity", pattern: "Pattern identification", explain: "Explain the approach", scenario: "Scenario",
};

export function Quiz({ topicId, questions, passPct }: { topicId: string; questions: QuizQuestion[]; passPct: number }) {
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [result, setResult] = useState<QuizResult | null>(null);
  const [pending, start] = useTransition();
  const startedAt = useRef<number>(0);
  const toast = useToast();
  const reward = useRewardToast();
  const router = useRouter();

  const choose = (qi: number, oi: number) => {
    if (result) return;
    if (!startedAt.current) startedAt.current = nowMs();
    setAnswers((a) => a.map((x, i) => (i === qi ? oi : x)));
  };

  const submit = () => start(async () => {
    const seconds = startedAt.current ? (nowMs() - startedAt.current) / 1000 : null;
    const r = await submitQuiz(topicId, answers.map((a) => a ?? -1), seconds);
    if (!r.ok) return toast({ kind: "error", title: r.error });
    setResult(r.data);
    reward(r.data, r.data.passed ? `Passed with ${r.data.scorePct}%` : `${r.data.scorePct}% — ${passPct}% needed to pass`);
    router.refresh();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  const retry = () => {
    setResult(null);
    setAnswers(questions.map(() => null));
    startedAt.current = 0;
  };

  const resultFor = (qid: string) => result?.results.find((r) => r.questionId === qid);
  const answered = answers.filter((a) => a !== null).length;

  return (
    <div className="space-y-4">
      {result && (
        <Card className={result.passed ? "border-mint-300 bg-mint-100/50 dark:bg-mint-700/15" : "border-coral-100 bg-coral-100/40"} aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-display text-3xl font-semibold">{result.scorePct}%</p>
              <p className="text-sm text-ink-soft">{result.correct}/{result.total} correct · {result.passed ? "Passed" : `${passPct}% needed to pass`}{result.topicReview ? " · topic review recorded" : ""}</p>
            </div>
            <Button variant="secondary" onClick={retry}><RotateCcw className="size-4" /> Try again</Button>
          </div>
        </Card>
      )}
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4">
        {questions.map((q, qi) => {
          const r = resultFor(q.id);
          return (
            <Card key={q.id}>
              <fieldset>
                <legend className="mb-3 w-full">
                  <span className="mb-1 flex items-center gap-2 text-xs font-bold text-muted">Question {qi + 1} <Badge tone="lav">{KIND_LABEL[q.kind] ?? q.kind}</Badge></span>
                  <span className="block font-bold text-ink">{q.prompt}</span>
                </legend>
                <div className="grid gap-2">
                  {q.options.map((opt, oi) => {
                    const chosen = answers[qi] === oi;
                    const isCorrect = r && r.correctIndex === oi;
                    const isWrongChoice = r && chosen && !r.correct;
                    return (
                      <label key={oi} className={cn("flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition",
                        isCorrect ? "border-mint-500 bg-mint-100/70 dark:bg-mint-700/20" : isWrongChoice ? "border-coral-500 bg-coral-100/60" :
                        chosen ? "border-lav-300 bg-lav-100/70 dark:bg-lav-700/20" : "border-line hover:border-line-strong", result && "cursor-default")}>
                        <input type="radio" name={q.id} className="mt-1 accent-[var(--color-lav-500)]" checked={chosen} onChange={() => choose(qi, oi)} disabled={!!result} />
                        <span className="flex-1">{opt}</span>
                        {isCorrect && <CheckCircle2 className="size-5 text-mint-500" aria-label="Correct answer" />}
                        {isWrongChoice && <XCircle className="size-5 text-coral-500" aria-label="Your answer" />}
                      </label>
                    );
                  })}
                </div>
                {r && <p className="mt-3 rounded-xl bg-surface-2 p-3 text-sm text-ink-soft"><strong className="text-ink">Why: </strong>{r.explanation}</p>}
              </fieldset>
            </Card>
          );
        })}
        {!result && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
            <span className="text-sm text-muted">{answered}/{questions.length} answered</span>
            <Button type="submit" size="lg" disabled={pending || answered < questions.length}>{pending ? "Grading…" : "Submit answers"}</Button>
          </div>
        )}
      </form>
    </div>
  );
}
