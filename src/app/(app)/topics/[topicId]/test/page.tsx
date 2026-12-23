import Link from "next/link";
import { notFound } from "next/navigation";
import { nowMs } from "@/lib/clock";
import { getTopicContext } from "@/lib/data/topic";
import { db } from "@/lib/data/session";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { StartButton, TimedStart } from "@/components/assess/start-controls";
import { shortDate } from "@/lib/format";
import { MODES, TOPIC_MODE_SIZE, TYPE_LABEL, formatDuration, type AssessmentMode, type QuestionType } from "@/lib/assessments";

interface PoolRow { qtype: QuestionType; difficulty: "easy" | "medium" | "hard"; minutes: number; pool: "quick" | "topic" | "mastery" | null }

/** Estimated minutes for n questions drawn from the pool (open answers capped like the server does). */
function estimate(pool: PoolRow[], n: number, openCap: number) {
  const closed = pool.filter((q) => q.qtype !== "open");
  const open = pool.filter((q) => q.qtype === "open");
  const avg = closed.length ? closed.reduce((s, q) => s + Number(q.minutes), 0) / closed.length : 1;
  const openN = Math.min(openCap, open.length);
  const openMin = open.length ? open.reduce((s, q) => s + Number(q.minutes), 0) / open.length : 0;
  const closedN = Math.min(n - openN, closed.length);
  return Math.max(1, Math.ceil(closedN * avg + openN * openMin));
}

export default async function TestPage({ params }: PageProps<"/topics/[topicId]/test">) {
  const { topicId } = await params;
  const t = await getTopicContext(topicId);
  if (!t) notFound();
  const supabase = await db();
  const [{ data: questions }, { data: attempts }, { data: dueQs }] = await Promise.all([
    supabase.from("quiz_questions").select("qtype, difficulty, minutes, pool").eq("topic_id", topicId),
    supabase.from("assessments").select("id, mode, status, score_pct, correct, graded, started_at, expires_at")
      .eq("topic_id", topicId).eq("user_id", t.ctx.me.id).order("started_at", { ascending: false }).limit(8),
    supabase.from("question_reviews").select("question_id").eq("user_id", t.ctx.me.id).eq("topic_id", topicId).lte("due_at", new Date(nowMs()).toISOString()),
  ]);
  const pool = (questions ?? []) as PoolRow[];
  if (!pool.length) return <EmptyState title="No assessment for this topic yet" />;
  const pass = t.topic.completion_requirements.quizPct ?? 65;
  const master = t.topic.mastery_requirements.quizPct ?? 80;
  const dueReview = t.revisions.find((r) => r.topic_id === topicId && new Date(r.due_at).getTime() <= nowMs());
  const active = (attempts ?? []).find((a) => a.status === "active" && (!a.expires_at || new Date(a.expires_at).getTime() > nowMs()));
  const closedAvg = pool.filter((q) => q.qtype !== "open").reduce((s, q) => s + Number(q.minutes), 0) / Math.max(1, pool.filter((q) => q.qtype !== "open").length);

  const byType = Object.entries(pool.reduce<Record<string, number>>((m, q) => ({ ...m, [q.qtype]: (m[q.qtype] ?? 0) + 1 }), {}));
  const byDiff = (["easy", "medium", "hard"] as const).map((d) => [d, pool.filter((q) => q.difficulty === d).length] as const);
  // Each mode draws from its own pool, so the three tests never share a question.
  const poolOf = (mode: "quick" | "topic" | "mastery") => pool.filter((q) => q.pool === mode);
  const sized = (mode: "quick" | "topic" | "mastery", openCap: number) => {
    const p = poolOf(mode);
    const n = Math.min(TOPIC_MODE_SIZE[mode], p.length);
    return { n, minutes: estimate(p, n, openCap), size: p.length };
  };
  const quick = sized("quick", 0), topic = sized("topic", 1), mastery = sized("mastery", 2);

  const modes: { mode: AssessmentMode; n: number; minutes: number; note: string; size: number }[] = [
    { mode: "quick", n: quick.n, size: quick.size, minutes: quick.minutes, note: `Hints available · drawn from ${quick.size} warm-up questions` },
    { mode: "topic", n: topic.n, size: topic.size, minutes: topic.minutes, note: `${pass}%+ counts towards completion · ${topic.size}-question pool` },
    { mode: "mastery", n: mastery.n, size: mastery.size, minutes: mastery.minutes, note: `${master}%+ with reviews counts towards mastery · ${mastery.size} hardest questions` },
  ];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-4">
        {active && (
          <Card className="flex flex-wrap items-center justify-between gap-3 tone-secondary">
            <div>
              <p className="font-bold">You have a {MODES[active.mode as AssessmentMode].label.toLowerCase()} in progress</p>
              <p className="text-sm text-muted">Your answers are saved. Pick up where you left off.</p>
            </div>
            <Link href={`/assess/${active.id}`} className="inline-flex h-10 items-center accent-fill rounded-full px-5 font-semibold transition-transform duration-150 active:scale-[0.96]">Resume</Link>
          </Card>
        )}
        {dueReview && (
          <Card className="tone-butter">
            <p className="font-bold text-butter-700 dark:text-butter-300">Topic review due</p>
            <p className="text-sm text-ink-soft">Passing a topic test now counts as your spaced review and extends the interval.</p>
          </Card>
        )}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {modes.map((m) => (
            <Card key={m.mode} className="flex flex-col">
              <p className="font-display text-title-3 font-semibold">{MODES[m.mode].label}</p>
              <p className="mt-1 flex-1 text-sm text-ink-soft">{MODES[m.mode].blurb}</p>
              <p className="mt-3 text-xs font-bold text-muted">
                {m.n} questions · about {formatDuration(m.minutes)}
                {m.n < TOPIC_MODE_SIZE[m.mode as keyof typeof TOPIC_MODE_SIZE] && <span className="font-normal"> (only {m.size} in this pool)</span>}
              </p>
              <p className="text-xs text-muted">{m.note}</p>
              <StartButton mode={m.mode} topicId={topicId} variant={m.mode === "topic" ? "primary" : "secondary"} className="mt-4">
                {m.mode === "quick" ? "Practise" : "Start"}
              </StartButton>
            </Card>
          ))}
        </div>
        <Card>
          <p className="font-display text-title-3 font-semibold">{MODES.timed.label}</p>
          <p className="mb-4 mt-1 text-sm text-ink-soft">{MODES.timed.blurb} If the time runs out, whatever you&apos;ve saved is scored.</p>
          <TimedStart topicId={topicId} avgMinutes={closedAvg} maxCount={pool.filter((q) => q.qtype !== "open").length} />
        </Card>
      </div>

      <aside className="space-y-4">
        <Card>
          <p className="font-bold">Question bank</p>
          <p className="mt-1 text-sm text-ink-soft">{pool.length} questions on {t.topic.title}. Each attempt draws a fresh mix.</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {byType.map(([k, n]) => <Badge key={k} tone="secondary">{TYPE_LABEL[k as QuestionType]} · {n}</Badge>)}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {byDiff.map(([d, n]) => <Badge key={d}>{d} · {n}</Badge>)}
          </div>
          {(dueQs ?? []).length > 0 && (
            <p className="mt-3 text-sm"><Link href="/assess" className="font-bold text-secondary-500 underline-offset-2 hover:underline">{dueQs!.length} missed question{dueQs!.length === 1 ? "" : "s"} due for review</Link></p>
          )}
        </Card>
        <Card>
          <p className="font-bold">How it&apos;s scored</p>
          <ul className="mt-2 space-y-1.5 text-sm text-ink-soft">
            <li>Scored on the server. Answers and explanations reach your browser only after you submit.</li>
            <li>Written answers are self-reviewed against a rubric and never earn XP.</li>
            <li>Pass XP is awarded once per topic, however many times you retake.</li>
          </ul>
        </Card>
        <Card>
          <p className="font-bold">Your attempts</p>
          {(attempts ?? []).length === 0 ? <p className="mt-2 text-sm text-muted">No attempts yet. Start with a quick quiz.</p> : (
            <ul className="mt-2 space-y-1.5 text-sm">
              {(attempts ?? []).map((h) => (
                <li key={h.id}>
                  <Link href={`/assess/${h.id}`} className="flex justify-between gap-2 rounded-lg px-1 py-0.5 hover:bg-surface-2">
                    <span className="text-muted">{shortDate(h.started_at)} · {MODES[h.mode as AssessmentMode].label}</span>
                    {h.status === "active" ? <span className="font-bold text-secondary-500">In progress</span>
                      : <span className={(h.score_pct ?? 0) >= pass ? "font-bold text-mint-700 dark:text-mint-300" : "font-bold text-coral-500"}>{h.score_pct ?? "–"}%</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </aside>
    </div>
  );
}
