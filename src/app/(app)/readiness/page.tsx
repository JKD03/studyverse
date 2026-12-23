import Link from "next/link";
import { Info } from "lucide-react";
import { getGroupContext, db } from "@/lib/data/session";
import { getCurriculum } from "@/lib/data/curriculum";
import { getAttempts, getProgress, getRevisionQueue } from "@/lib/data/progress";
import { AREA_WEIGHTS, computeReadiness } from "@/lib/readiness";
import { Badge, Card, CardTitle, PageHeader, ProgressBar, ProgressRing } from "@/components/ui/primitives";
import type { MockInterview } from "@/lib/types";

export const metadata = { title: "Interview readiness" };

const scoreColor = (s: number) => (s >= 75 ? "var(--color-mint-500)" : s >= 50 ? "var(--color-butter-500)" : "var(--color-coral-500)");

export default async function ReadinessPage() {
  const { me } = await getGroupContext();
  const supabase = await db();
  const [cur, progress, attempts, done, { data: mocks }] = await Promise.all([
    getCurriculum(), getProgress([me.id]), getAttempts(me.id, { limit: 5000 }), getRevisionQueue(me.id, "done", 2000),
    supabase.from("mock_interviews").select("kind, score_pct, partner_score_pct, ended_at, status").eq("user_id", me.id).eq("status", "completed"),
  ]);

  const independentCoreByTopic: Record<string, number> = {};
  const indepProblems = new Set(attempts.filter((a) => a.independent).map((a) => a.problem_id));
  for (const [topicId, links] of Object.entries(cur.problemsByTopic)) {
    independentCoreByTopic[topicId] = links.filter((l) => l.is_core && indepProblems.has(l.problem_id)).length;
  }
  const revisions = done.filter((r) => r.outcome).map((r) => {
    const topicId = r.topic_id ?? (r.problem_id ? cur.topicOfProblem[r.problem_id] : "");
    return { track_id: cur.topicById.get(topicId)?.track_id ?? "", outcome: r.outcome as "success" | "fail" };
  });

  const report = computeReadiness({
    tracks: cur.tracks.map((t) => ({ id: t.id, title: t.title })),
    topics: cur.topics.map((t) => ({ id: t.id, track_id: t.track_id })),
    progress: progress.map((p) => ({ topic_id: p.topic_id, state: p.state, mastery_score: p.mastery_score, quiz_best_pct: p.quiz_best_pct })),
    coreByTopic: cur.coreByTopic,
    independentCoreByTopic,
    revisions,
    mocks: (mocks ?? []) as Pick<MockInterview, "kind" | "score_pct" | "partner_score_pct" | "ended_at">[],
  });

  return (
    <>
      <PageHeader eyebrow="Interview readiness" title="Readiness report"
        subtitle="Built from demonstrated evidence — mastery, independent solves, retention and timed mocks — not just completed checklists." />

      <div className="mb-5 grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <Card className="flex flex-col items-center text-center">
          <ProgressRing value={report.overall} size={170} stroke={14} color={scoreColor(report.overall)} label={`Overall readiness ${report.overall}`}>
            <span><span className="block font-display text-5xl font-semibold">{report.overall}</span><span className="text-xs font-bold text-muted">of 100</span></span>
          </ProgressRing>
          <p className="mt-3 font-display text-title-3 font-semibold">{report.band}</p>
          <p className="mt-1 max-w-sm text-sm text-muted">A weighted blend of the eight areas below. Use it to decide what to work on — it isn&apos;t a prediction of interview outcomes or an offer.</p>
        </Card>
        <Card>
          <CardTitle>Strengths &amp; focus areas</CardTitle>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-2 text-sm font-bold text-mint-700 dark:text-mint-300">Strongest</p>
              {report.strengths.length ? report.strengths.map((a) => <p key={a.trackId} className="mb-1 font-bold">{a.title} <span className="text-muted">· {a.score}</span></p>)
                : <p className="text-sm text-muted">Build some evidence first — strengths appear above 50.</p>}
            </div>
            <div>
              <p className="mb-2 text-sm font-bold text-coral-500">Needs work</p>
              {report.weaknesses.map((a) => (
                <div key={a.trackId} className="mb-2">
                  <p className="font-bold">{a.title} <span className="text-muted">· {a.score}</span></p>
                  <p className="text-xs text-ink-soft">{a.nextAction}</p>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {report.areas.map((a) => (
          <Card key={a.trackId}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <Link href={`/tracks/${a.trackId}`} className="font-display text-title-3 font-semibold hover:text-primary-500">{a.title}</Link>
              <div className="flex items-center gap-2">
                <Badge tone={a.confidence === "high" ? "mint" : a.confidence === "medium" ? "butter" : "neutral"}>{a.confidence} confidence</Badge>
                <span className="font-display text-title-2 font-semibold" style={{ color: scoreColor(a.score) }}>{a.score}</span>
              </div>
            </div>
            <ul className="space-y-2.5">
              {a.components.map((c) => (
                <li key={c.key}>
                  <div className="flex justify-between text-sm"><span className="font-bold">{c.label} <span className="text-xs font-normal text-muted">weight {c.weight}</span></span><span className="text-muted">{c.score === null ? "no data" : c.score}</span></div>
                  <ProgressBar value={c.score ?? 0} tone={c.score === null ? "sky" : "secondary"} size="sm" className="mt-1" label={c.label} />
                  <p className="mt-0.5 text-xs text-muted">{c.evidence}</p>
                </li>
              ))}
            </ul>
            <p className="mt-3 well rounded-2xl p-3 text-xs text-ink-soft"><strong>Next: </strong>{a.nextAction}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-5">
        <CardTitle icon={<Info className="size-5" />}>How scores are calculated</CardTitle>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-soft">
          <li>Each area averages the components that have evidence: completion 15, mastery 20, assessments 15, independent solves 15, revision retention 15, timed mocks 20 (where a mock type exists).</li>
          <li>Components without evidence are excluded and lower the <em>confidence</em> instead of counting as zero. Retention needs at least three reviews.</li>
          <li>Mock scores use your partner&apos;s review when available (otherwise your self-assessment), averaged over the last three mocks.</li>
          <li>Overall weights: {Object.entries(AREA_WEIGHTS).map(([k, v]) => `${cur.trackById.get(k)?.title ?? k} ${v}`).join(" · ")}.</li>
        </ul>
      </Card>
    </>
  );
}
