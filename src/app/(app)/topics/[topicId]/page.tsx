import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Circle, Crown, Lock, Target } from "lucide-react";
import { getTopicContext } from "@/lib/data/topic";
import { getRevisionQueue } from "@/lib/data/progress";
import { Card, CardTitle, ButtonLink, StateBadge, ProgressBar } from "@/components/ui/primitives";
import { Checklist } from "./checklist";

function Req({ ok, label, detail }: { ok: boolean; label: string; detail?: string }) {
  return (
    <li className="flex items-start gap-2.5">
      {ok ? <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-mint-500" /> : <Circle className="mt-0.5 size-5 shrink-0 text-line-strong" />}
      <span><span className={ok ? "font-bold text-ink" : "font-bold text-ink-soft"}>{label}</span>{detail && <span className="block text-xs text-muted">{detail}</span>}</span>
    </li>
  );
}

export default async function TopicOverview({ params }: PageProps<"/topics/[topicId]">) {
  const { topicId } = await params;
  const t = await getTopicContext(topicId);
  if (!t) notFound();
  const { topic, mine, cur } = t;
  const req = topic.completion_requirements;
  const mreq = topic.mastery_requirements;
  const quizBest = mine?.quiz_best_pct ?? 0;
  const done = await getRevisionQueue(t.ctx.me.id, "done", 500);
  const topicProblemIds = new Set(t.links.map((l) => l.problem_id));
  const revisionsPassed = done.filter((r) => r.outcome === "success" && (r.topic_id === topicId || (r.problem_id && topicProblemIds.has(r.problem_id)))).length;
  const checklistDone = topic.checklist.every((_, i) => t.checked.has(i));
  const prereqs = (cur.prereqs[topicId] ?? []).map((id) => cur.topicById.get(id)!).filter(Boolean);
  const unlocks = (cur.dependents[topicId] ?? []).map((id) => cur.topicById.get(id)!).filter(Boolean);
  const coreNeed = req.coreSolvedPct && t.coreTotal ? Math.ceil((req.coreSolvedPct / 100) * t.coreTotal) : 0;
  const indepNeed = mreq.independentCorePct && t.coreTotal ? Math.ceil((mreq.independentCorePct / 100) * t.coreTotal) : 0;

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-5">
        <Card>
          <CardTitle icon={<Target className="size-5" />}>What you&apos;ll learn</CardTitle>
          <ul className="space-y-2 text-ink-soft">
            {topic.objectives.map((o) => <li key={o} className="flex gap-2"><CheckCircle2 className="mt-0.5 size-4 shrink-0 text-lav-500" />{o}</li>)}
          </ul>
          <div className="mt-5 flex flex-wrap gap-2">
            <ButtonLink href={`/topics/${topicId}/read`}>Start reading</ButtonLink>
            <ButtonLink href={`/topics/${topicId}/watch`} variant="secondary">Watch lessons</ButtonLink>
            {t.links.length > 0 && <ButtonLink href={`/topics/${topicId}/practice`} variant="secondary">Practise</ButtonLink>}
          </div>
        </Card>

        {topic.checklist.length > 0 && (
          <Card>
            <CardTitle>{topic.kind === "case_study" ? "Case-study walkthrough" : topic.kind === "exercise" ? "Exercise checklist" : "Practical checklist"}</CardTitle>
            <p className="mb-3 text-sm text-muted">Tick each step only once you&apos;ve actually written it down or explained it to your partner.</p>
            <Checklist topicId={topicId} items={topic.checklist} checked={[...t.checked]} />
          </Card>
        )}

        {(prereqs.length > 0 || unlocks.length > 0) && (
          <Card>
            <CardTitle>Where this fits</CardTitle>
            {prereqs.length > 0 && (
              <>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Prerequisites</p>
                <ul className="mb-4 flex flex-wrap gap-2">
                  {prereqs.map((p) => (
                    <li key={p.id}><Link href={`/topics/${p.id}`} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-sm font-bold hover:border-lav-300"><Lock className="size-3 text-muted" />{p.title}</Link></li>
                  ))}
                </ul>
              </>
            )}
            {unlocks.length > 0 && (
              <>
                <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted">Unlocks</p>
                <ul className="flex flex-wrap gap-2">
                  {unlocks.map((p) => <li key={p.id}><Link href={`/topics/${p.id}`} className="inline-block rounded-full bg-surface-2 px-3 py-1 text-sm font-bold hover:text-pink-500">{p.title}</Link></li>)}
                </ul>
              </>
            )}
          </Card>
        )}
      </div>

      <div className="space-y-5">
        <Card>
          <CardTitle action={<StateBadge state={mine?.state ?? "not_started"} />}>Completion</CardTitle>
          <ul className="space-y-3 text-sm">
            {req.notes !== false && <Req ok={!!mine?.notes_read_at} label="Read the notes" detail="Mark them as read at the end of the Read tab" />}
            {req.quizPct !== undefined && <Req ok={quizBest >= req.quizPct} label={`Score ${req.quizPct}%+ on the assessment`} detail={`Best so far: ${mine?.quiz_best_pct ?? "—"}%`} />}
            {coreNeed > 0 && <Req ok={t.coreSolved >= coreNeed} label={`Solve ${coreNeed} of ${t.coreTotal} core problems`} detail={`${t.coreSolved} solved (hints allowed)`} />}
            {req.checklist && topic.checklist.length > 0 && <Req ok={checklistDone} label="Finish the checklist" detail={`${t.checked.size}/${topic.checklist.length} steps`} />}
          </ul>
        </Card>
        <Card>
          <CardTitle icon={<Crown className="size-5 text-butter-500" />}>Mastery</CardTitle>
          <p className="mb-3 text-xs text-muted">Mastery needs stronger, later evidence than completion.</p>
          <ul className="space-y-3 text-sm">
            <Req ok={mine?.state === "completed" || mine?.state === "mastered"} label="Complete the topic" />
            {mreq.quizPct !== undefined && <Req ok={quizBest >= mreq.quizPct} label={`Score ${mreq.quizPct}%+ on the assessment`} />}
            {indepNeed > 0 && <Req ok={t.coreIndependent >= indepNeed} label={`Solve ${indepNeed} core problems independently`} detail={`${t.coreIndependent} so far — no hints, no solutions`} />}
            {(mreq.revisionsPassed ?? 0) > 0 && <Req ok={revisionsPassed >= (mreq.revisionsPassed ?? 0)} label={`Pass ${mreq.revisionsPassed} spaced revision${(mreq.revisionsPassed ?? 0) > 1 ? "s" : ""}`} detail="Scheduled automatically after you solve problems or complete the topic" />}
          </ul>
          <div className="mt-4">
            <div className="flex justify-between text-xs font-bold text-muted"><span>Mastery score</span><span>{mine?.mastery_score ?? 0}/100</span></div>
            <ProgressBar value={mine?.mastery_score ?? 0} tone="butter" className="mt-1.5" label="Mastery score" />
            <p className="mt-2 text-xs text-muted">Score = notes 10 + assessment 25 + practice 25 + independence 25 + revisions 15.</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
