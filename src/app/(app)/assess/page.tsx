import Link from "next/link";
import { ArrowRight, Mic } from "lucide-react";
import { db, getGroupContext } from "@/lib/data/session";
import { nowMs } from "@/lib/clock";
import { Card, CardTitle, PageHeader, ProgressBar } from "@/components/ui/primitives";
import { CountStart, StartButton, TrackStart } from "@/components/assess/start-controls";
import { shortDate } from "@/lib/format";
import { MODES, type AssessmentMode } from "@/lib/assessments";

export const metadata = { title: "Assessments" };

export default async function AssessHub() {
  const { me } = await getGroupContext();
  const supabase = await db();
  const now = new Date(nowMs()).toISOString();
  const [{ data: tracks }, { data: topics }, { data: qs }, { data: due }, { data: nextDue }, { data: recent }, { data: history }] = await Promise.all([
    supabase.from("tracks").select("id, title").order("sort_order"),
    supabase.from("topics").select("id, title, track_id"),
    supabase.from("quiz_questions").select("topic_id, qtype, minutes").limit(5000),
    supabase.from("question_reviews").select("question_id").eq("user_id", me.id).lte("due_at", now),
    supabase.from("question_reviews").select("due_at").eq("user_id", me.id).gt("due_at", now).order("due_at").limit(1),
    supabase.from("assessments").select("id, mode, status, score_pct, topic_id, track_id, started_at").eq("user_id", me.id)
      .order("started_at", { ascending: false }).limit(10),
    supabase.from("question_attempts").select("topic_id, correct, difficulty, seconds").eq("user_id", me.id).not("correct", "is", null)
      .order("created_at", { ascending: false }).limit(3000),
  ]);
  const { data: lapsed } = await supabase.from("question_reviews").select("question_id").eq("user_id", me.id).gte("lapses", 2);

  const topicTrack = new Map((topics ?? []).map((t) => [t.id as string, t.track_id as string]));
  const topicTitle = new Map((topics ?? []).map((t) => [t.id as string, t.title as string]));
  const closed = (qs ?? []).filter((q) => q.qtype !== "open");
  const avg = (rows: typeof closed) => rows.length ? rows.reduce((s, q) => s + Number(q.minutes), 0) / rows.length : 1;
  const trackRows = (tracks ?? []).map((t) => {
    const rows = closed.filter((q) => topicTrack.get(q.topic_id) === t.id);
    return { id: t.id as string, title: t.title as string, questions: rows.length, avgMinutes: avg(rows) };
  });

  // Weakest topics by accuracy (at least 4 graded answers so one slip doesn't define a topic).
  const byTopic = new Map<string, { c: number; g: number }>();
  for (const h of history ?? []) {
    const v = byTopic.get(h.topic_id) ?? { c: 0, g: 0 };
    v.g++; if (h.correct) v.c++;
    byTopic.set(h.topic_id, v);
  }
  const weak = [...byTopic.entries()].filter(([, v]) => v.g >= 4).map(([id, v]) => ({ id, pct: Math.round((v.c * 100) / v.g), g: v.g }))
    .sort((a, b) => a.pct - b.pct).slice(0, 5);
  const dueCount = (due ?? []).length;

  // Insights from real answers: accuracy by difficulty, pace, repeated mistakes and recent trend.
  const h = history ?? [];
  const acc = (rows: typeof h) => rows.length ? Math.round((rows.filter((r) => r.correct).length * 100) / rows.length) : null;
  const byDiff = (["easy", "medium", "hard"] as const).map((d) => ({ d, n: h.filter((r) => r.difficulty === d).length, pct: acc(h.filter((r) => r.difficulty === d)) }));
  const timed = h.filter((r) => (r.seconds ?? 0) > 0);
  const avgSeconds = timed.length ? Math.round(timed.reduce((s, r) => s + (r.seconds ?? 0), 0) / timed.length) : null;
  const recentPct = acc(h.slice(0, 50));
  const before = h.length >= 100 ? acc(h.slice(50, 100)) : null;

  return (
    <>
      <PageHeader title="Assessments" subtitle="Tests at every level, scored on the server. Missed questions come back on a spaced schedule." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardTitle>{MODES.revision.label}</CardTitle>
          {dueCount > 0 ? (
            <>
              <p className="text-sm text-ink-soft">{dueCount} question{dueCount === 1 ? " is" : "s are"} due. Getting {dueCount === 1 ? "it" : "them"} right pushes the next review further out.</p>
              <StartButton mode="revision" className="mt-4">Review {Math.min(dueCount, 10)} now</StartButton>
            </>
          ) : (
            <p className="text-sm text-ink-soft">
              Nothing due. {nextDue?.[0] ? `Next review ${shortDate(nextDue[0].due_at)}.` : "Questions you miss in any test will show up here."}
            </p>
          )}
        </Card>
        <Card>
          <CardTitle>{MODES.mixed.label}</CardTitle>
          <p className="mb-4 text-sm text-ink-soft">{MODES.mixed.blurb} Spread across every track, easy to hard.</p>
          <CountStart mode="mixed" options={[10, 15, 20, 25]} avgMinutes={avg(closed)} label="Mixed test" />
        </Card>
        <Card>
          <CardTitle>{MODES.track.label}</CardTitle>
          <p className="mb-4 text-sm text-ink-soft">{MODES.track.blurb} Passing at 70%+ earns a one-time track bonus.</p>
          <TrackStart tracks={trackRows.filter((t) => t.questions >= 10)} />
        </Card>
        <Card>
          <CardTitle>Topic tests and timed challenges</CardTitle>
          <p className="text-sm text-ink-soft">Every topic has a quick quiz, a topic test, a timed challenge and a mastery test on its Test tab.</p>
          {weak.length > 0 ? (
            <ul className="mt-4 space-y-2.5">
              {weak.map((w) => (
                <li key={w.id}>
                  <Link href={`/topics/${w.id}/test`} className="group block rounded-xl px-1 py-1 hover:bg-surface-2">
                    <span className="mb-1 flex justify-between text-sm"><span className="font-semibold">{topicTitle.get(w.id) ?? w.id}</span><span className="text-muted">{w.pct}% of {w.g}</span></span>
                    <ProgressBar value={w.pct} tone={w.pct >= 70 ? "mint" : "butter"} size="sm" label={`${topicTitle.get(w.id)} accuracy`} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : <Link href="/roadmap" className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-secondary-500">Pick a topic on the roadmap <ArrowRight className="size-4" /></Link>}
        </Card>
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="mb-1" icon={<Mic className="size-5" />}>Mock interview</CardTitle>
              <p className="text-sm text-ink-soft">Timed coding, system design or behavioural rounds, reviewed by your partner.</p>
            </div>
            <Link href="/mock-interview" className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line-strong px-4 font-semibold transition-[transform,background-color] duration-150 hover:bg-surface-2 active:scale-[0.97]">
              Open mock interviews <ArrowRight className="size-4" />
            </Link>
          </div>
        </Card>
      </div>

      {h.length > 0 && (
        <Card className="mt-5">
          <CardTitle>Your learning signals</CardTitle>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-sm font-bold text-muted">Accuracy by difficulty</p>
              <ul className="mt-2 space-y-1.5 text-sm">
                {byDiff.map((x) => (
                  <li key={x.d}>
                    <span className="mb-0.5 flex justify-between"><span className="capitalize">{x.d}</span><span className="text-muted">{x.pct ?? "–"}{x.pct !== null ? "%" : ""} · {x.n}</span></span>
                    <ProgressBar value={x.pct ?? 0} size="sm" tone={(x.pct ?? 0) >= 70 ? "mint" : "butter"} label={`${x.d} accuracy`} />
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-sm font-bold text-muted">Recent trend</p>
              <p className="mt-2 font-display text-title-2 font-semibold">{recentPct ?? "–"}%</p>
              <p className="text-xs text-muted">{before !== null ? `last 50 answers, vs ${before}% in the 50 before` : "last 50 answers"}</p>
            </div>
            <div>
              <p className="text-sm font-bold text-muted">Pace</p>
              <p className="mt-2 font-display text-title-2 font-semibold">{avgSeconds !== null ? `${avgSeconds}s` : "–"}</p>
              <p className="text-xs text-muted">average per question</p>
            </div>
            <div>
              <p className="text-sm font-bold text-muted">Repeated mistakes</p>
              <p className="mt-2 font-display text-title-2 font-semibold">{(lapsed ?? []).length}</p>
              <p className="text-xs text-muted">questions missed twice or more; they return in revision</p>
            </div>
          </div>
        </Card>
      )}

      <Card className="mt-5">
        <CardTitle>Recent attempts</CardTitle>
        {(recent ?? []).length === 0 ? <p className="text-sm text-muted">No attempts yet. Try a quick quiz on any topic to get started.</p> : (
          <ul className="divide-y divide-line">
            {(recent ?? []).map((r) => (
              <li key={r.id}>
                <Link href={`/assess/${r.id}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 hover:text-ink">
                  <span className="text-sm"><span className="font-bold">{MODES[r.mode as AssessmentMode].label}</span>
                    <span className="text-muted"> · {r.topic_id ? topicTitle.get(r.topic_id) : r.track_id ? trackRows.find((t) => t.id === r.track_id)?.title : r.mode === "mixed" ? "All tracks" : "Due reviews"} · {shortDate(r.started_at)}</span></span>
                  {r.status === "active" ? <span className="text-sm font-bold text-secondary-500">Resume</span>
                    : <span className="text-sm font-bold">{r.score_pct ?? "–"}%</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
