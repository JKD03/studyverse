import { nowMs } from "@/lib/clock";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTopicContext } from "@/lib/data/topic";
import { db } from "@/lib/data/session";
import { Badge, ButtonLink, Card, CardTitle, EmptyState } from "@/components/ui/primitives";
import { relativeTime, shortDate } from "@/lib/format";

export default async function RevisePage({ params }: PageProps<"/topics/[topicId]/revise">) {
  const { topicId } = await params;
  const t = await getTopicContext(topicId);
  if (!t) notFound();
  const supabase = await db();
  const [{ data: lastQuizzes }, { data: questions }] = await Promise.all([
    supabase.from("quiz_attempts").select("answers, score_pct, created_at").eq("topic_id", topicId).eq("user_id", t.ctx.me.id).order("created_at", { ascending: false }).limit(2),
    supabase.from("quiz_questions").select("id, prompt").eq("topic_id", topicId),
  ]);
  const promptOf = new Map(((questions ?? []) as { id: string; prompt: string }[]).map((q) => [q.id, q.prompt]));
  const latest = (lastQuizzes ?? [])[0] as { answers: { questionId: string; correct: boolean }[]; score_pct: number; created_at: string } | undefined;
  const previous = (lastQuizzes ?? [])[1] as { score_pct: number } | undefined;
  const missedConcepts = Array.isArray(latest?.answers) ? latest.answers.filter((a) => a && a.correct === false) : [];

  const missed = t.links
    .map((l) => ({ p: t.cur.problemById.get(l.problem_id)!, latest: t.latestByProblem.get(l.problem_id) }))
    .filter((x) => x.latest && !t.independent.has(x.p.id));
  const withNotes = t.attempts.filter((a) => a.notes).slice(0, 6);
  const now = nowMs();

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card>
        <CardTitle>Upcoming revisions</CardTitle>
        {t.revisions.length === 0 ? <EmptyState title="Nothing scheduled">Revisions appear after attempts and when you complete the topic.</EmptyState> : (
          <ul className="space-y-2">
            {t.revisions.map((r) => {
              const title = r.problem_id ? t.cur.problemById.get(r.problem_id)?.title : "Whole-topic review (retake the assessment)";
              const due = new Date(r.due_at).getTime() <= now;
              return (
                <li key={r.id} className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold">{title}</span>
                    <span className="text-xs text-muted">Step {r.step + 1} · {r.reason === "failed" ? "missed earlier" : r.reason === "hinted" ? "needed help" : r.reason === "topic_review" ? "retention check" : "spaced review"}</span>
                  </span>
                  {due ? (
                    <ButtonLink size="sm" href={r.problem_id ? `/problems/${r.problem_id}?revision=${r.id}` : `/topics/${topicId}/test`}>Revise now</ButtonLink>
                  ) : <Badge>{relativeTime(r.due_at)}</Badge>}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <CardTitle>Weak concepts</CardTitle>
        {!latest ? <EmptyState title="Take the assessment first">Questions you miss will show up here to revise.</EmptyState> : missedConcepts.length === 0 ? (
          <p className="text-sm text-ink-soft">You answered everything correctly on your last attempt ({latest.score_pct}%, {shortDate(latest.created_at)}). 🎉</p>
        ) : (
          <>
            <p className="mb-3 text-sm text-muted">Missed on your last attempt ({latest.score_pct}%{previous ? `, previously ${previous.score_pct}%` : ""}):</p>
            <ul className="space-y-2 text-sm">
              {missedConcepts.map((m) => <li key={m.questionId} className="rounded-xl bg-coral-100/50 px-3 py-2 text-ink-soft">{promptOf.get(m.questionId) ?? "Question"}</li>)}
            </ul>
            <ButtonLink href={`/topics/${topicId}/read`} variant="secondary" size="sm" className="mt-3">Re-read the notes</ButtonLink>
          </>
        )}
      </Card>

      <Card>
        <CardTitle>Problems to re-solve</CardTitle>
        {missed.length === 0 ? <p className="text-sm text-muted">No missed or hinted problems in this topic.</p> : (
          <ul className="divide-y divide-line">
            {missed.map(({ p, latest: a }) => (
              <li key={p.id} className="flex items-center justify-between gap-2 py-2.5">
                <Link href={`/problems/${p.id}`} className="font-bold hover:text-primary-500">{p.title}</Link>
                <Badge tone={a?.result === "failed" ? "coral" : "butter"}>{a?.result.replace(/_/g, " ")}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardTitle>Notes from earlier attempts</CardTitle>
        {withNotes.length === 0 ? <p className="text-sm text-muted">Add notes when logging attempts — they&apos;ll be collected here.</p> : (
          <ul className="space-y-2.5">
            {withNotes.map((a) => (
              <li key={a.id} className="rounded-xl bg-surface-2 p-3 text-sm">
                <p className="mb-1 text-xs font-bold text-muted">{t.cur.problemById.get(a.problem_id)?.title} · {shortDate(a.attempted_at)}</p>
                <p className="whitespace-pre-wrap text-ink-soft">{a.notes}</p>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
