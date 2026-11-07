import { nowMs } from "@/lib/clock";
import Link from "next/link";
import { getGroupContext } from "@/lib/data/session";
import { getCurriculum } from "@/lib/data/curriculum";
import { getAttempts, getProgress, getRevisionQueue, statesFor } from "@/lib/data/progress";
import { recommendTopics } from "@/lib/recommendations";
import { Card, CardTitle, EmptyState, PageHeader, Stat } from "@/components/ui/primitives";
import { localDay, pct } from "@/lib/format";

export const metadata = { title: "Analytics" };

/** Colour scale for a 0–100 strength value (low = coral, high = mint). */
function heat(v: number | null) {
  if (v === null) return "var(--sv-surface-2)";
  if (v < 35) return "#f7c3b8";
  if (v < 55) return "#f6d98f";
  if (v < 75) return "#cfe8b6";
  return "#a7e2c6";
}

export default async function AnalyticsPage() {
  const { me } = await getGroupContext();
  const since = new Date(nowMs() - 56 * 86_400_000).toISOString();
  const [cur, attempts, progress, done] = await Promise.all([
    getCurriculum(), getAttempts(me.id, { since, limit: 2000 }), getProgress([me.id]), getRevisionQueue(me.id, "done", 1000),
  ]);
  const tz = me.timezone || "UTC";
  const states = statesFor(progress, me.id);
  const progressBy = new Map(progress.map((p) => [p.topic_id, p]));

  // Per-topic strength: accuracy of attempts, independence, revision retention and assessment.
  const byTopic = new Map<string, { attempts: number; solved: number; indep: number; revOk: number; revAll: number }>();
  for (const a of attempts) {
    const t = cur.topicOfProblem[a.problem_id];
    const s = byTopic.get(t) ?? { attempts: 0, solved: 0, indep: 0, revOk: 0, revAll: 0 };
    s.attempts++;
    if (a.result === "solved" || a.result === "solved_with_hints") s.solved++;
    if (a.independent) s.indep++;
    byTopic.set(t, s);
  }
  for (const r of done) {
    const t = r.topic_id ?? (r.problem_id ? cur.topicOfProblem[r.problem_id] : null);
    if (!t) continue;
    const s = byTopic.get(t) ?? { attempts: 0, solved: 0, indep: 0, revOk: 0, revAll: 0 };
    s.revAll++;
    if (r.outcome === "success") s.revOk++;
    byTopic.set(t, s);
  }
  const strength = (topicId: string): number | null => {
    const s = byTopic.get(topicId);
    const quiz = progressBy.get(topicId)?.quiz_best_pct ?? null;
    const parts: number[] = [];
    if (s && s.attempts >= 2) parts.push(pct(s.solved, s.attempts), pct(s.indep, s.attempts));
    if (s && s.revAll >= 2) parts.push(pct(s.revOk, s.revAll));
    if (quiz !== null) parts.push(quiz);
    return parts.length ? Math.round(parts.reduce((a, b) => a + b, 0) / parts.length) : null;
  };

  const weak = cur.topics.map((t) => ({ t, v: strength(t.id), s: byTopic.get(t.id) }))
    .filter((x) => x.v !== null && x.v < 60).sort((a, b) => (a.v as number) - (b.v as number)).slice(0, 6);

  // Weekly accuracy trend (8 weeks)
  const weeks = Array.from({ length: 8 }, (_, i) => {
    const end = nowMs() - (7 - i) * 7 * 86_400_000;
    const start = end - 7 * 86_400_000;
    const inWeek = attempts.filter((a) => { const t = new Date(a.attempted_at).getTime(); return t > start && t <= end; });
    return {
      label: localDay(new Date(start + 86_400_000), tz).slice(5),
      attempts: inWeek.length,
      accuracy: inWeek.length ? pct(inWeek.filter((a) => a.result === "solved" || a.result === "solved_with_hints").length, inWeek.length) : null,
      independent: inWeek.length ? pct(inWeek.filter((a) => a.independent).length, inWeek.length) : null,
    };
  });
  const thisWeek = weeks[7];
  const lastWeek = weeks[6];
  const totalAttempts = attempts.length;
  const indepRate = totalAttempts ? pct(attempts.filter((a) => a.independent).length, totalAttempts) : 0;
  const retention = done.length ? pct(done.filter((r) => r.outcome === "success").length, done.length) : null;
  const recs = recommendTopics(cur.topics, cur.prereqs, states, 4);

  return (
    <>
      <PageHeader eyebrow="Progress" title="Analytics" subtitle="Last 8 weeks of evidence: accuracy, independence, retention and where you're weakest." />
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Attempts (8 wks)" value={totalAttempts} />
        <Stat label="Independent-solve rate" value={totalAttempts ? `${indepRate}%` : "—"} hint="no hints or solutions" />
        <Stat label="Revision retention" value={retention === null ? "—" : `${retention}%`} hint={`${done.length} reviews`} />
        <Stat label="This week" value={`${thisWeek.attempts} attempts`} hint={lastWeek.attempts ? `${thisWeek.attempts >= lastWeek.attempts ? "▲" : "▼"} vs ${lastWeek.attempts} last week` : undefined} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <CardTitle>Accuracy trend</CardTitle>
          {totalAttempts === 0 ? <EmptyState title="No attempts yet">Log a few problem attempts to see trends.</EmptyState> : (
            <div>
              <svg viewBox="0 0 400 180" className="w-full" role="img" aria-label="Weekly accuracy and independent-solve rate">
                {[0, 25, 50, 75, 100].map((y) => (
                  <g key={y}><line x1="30" x2="395" y1={160 - y * 1.4} y2={160 - y * 1.4} stroke="var(--sv-border)" /><text x="0" y={164 - y * 1.4} fontSize="10" fill="var(--sv-muted)">{y}%</text></g>
                ))}
                {(["accuracy", "independent"] as const).map((key, k) => {
                  const pts = weeks.map((w, i) => (w[key] === null ? null : [40 + i * 50, 160 - (w[key] as number) * 1.4] as const)).filter(Boolean) as (readonly [number, number])[];
                  return (
                    <g key={key}>
                      <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={k ? "var(--color-mint-500)" : "var(--color-secondary-500)"} strokeWidth="2.5" strokeLinejoin="round" />
                      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill={k ? "var(--color-mint-500)" : "var(--color-secondary-500)"} />)}
                    </g>
                  );
                })}
                {weeks.map((w, i) => <text key={i} x={40 + i * 50} y="176" fontSize="9" textAnchor="middle" fill="var(--sv-muted)">{w.label}</text>)}
              </svg>
              <div className="mt-2 flex gap-4 text-xs font-bold text-muted">
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-secondary-500" />Solved</span>
                <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-mint-500" />Solved independently</span>
              </div>
            </div>
          )}
        </Card>

        <Card>
          <CardTitle>Weakest topics</CardTitle>
          {weak.length === 0 ? <p className="text-sm text-muted">No weak spots detected yet — keep logging attempts and taking assessments.</p> : (
            <ul className="space-y-2">
              {weak.map(({ t, v, s }) => (
                <li key={t.id}>
                  <Link href={`/topics/${t.id}/revise`} className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 hover:border-secondary-300">
                    <span className="min-w-0"><span className="block truncate font-bold">{t.title}</span>
                      <span className="text-xs text-muted">{s ? `${s.solved}/${s.attempts} solved · ${s.indep} solo` : "assessment only"}</span></span>
                    <span className="rounded-full px-2 py-0.5 text-xs font-extrabold text-[#2d2433]" style={{ background: heat(v) }}>{v}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="mt-5">
        <CardTitle>Topic strength heatmap</CardTitle>
        <p className="-mt-2 mb-4 text-xs text-muted">Blend of solve accuracy, independence, revision retention and best assessment score. Grey = not enough evidence yet.</p>
        <div className="space-y-3">
          {cur.tracks.map((tr) => (
            <div key={tr.id}>
              <p className="mb-1.5 text-xs font-bold text-muted">{tr.title}</p>
              <div className="flex flex-wrap gap-1.5">
                {cur.topicsByTrack(tr.id).map((t) => {
                  const v = strength(t.id);
                  return (
                    <Link key={t.id} href={`/topics/${t.id}`} title={`${t.title}: ${v ?? "no data"}`}
                      className="rounded-lg border border-line px-2 py-1 text-[0.7rem] font-bold text-[#2d2433] hover:ring-2 hover:ring-secondary-300"
                      style={{ background: heat(v) }}>
                      <span className={v === null ? "text-muted" : ""}>{t.title}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-5">
        <CardTitle>Recommended next topics</CardTitle>
        <p className="-mt-2 mb-3 text-xs text-muted">Based on prerequisites you&apos;ve completed and topics in progress.</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {recs.map((t) => (
            <Link key={t.id} href={`/topics/${t.id}`} className="rounded-xl border border-line p-3 hover:border-secondary-300">
              <p className="font-bold">{t.title}</p><p className="text-xs text-muted">{t.reason}</p>
            </Link>
          ))}
        </div>
      </Card>
    </>
  );
}
