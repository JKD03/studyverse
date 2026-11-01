import { nowMs } from "@/lib/clock";
import Link from "next/link";
import { CalendarClock } from "lucide-react";
import { getGroupContext } from "@/lib/data/session";
import { getCurriculum } from "@/lib/data/curriculum";
import { getRevisionQueue } from "@/lib/data/progress";
import { Badge, ButtonLink, Card, CardTitle, EmptyState, PageHeader, Stat } from "@/components/ui/primitives";
import { relativeTime, shortDate } from "@/lib/format";
import { SkipButton } from "./skip-button";
import type { RevisionItem } from "@/lib/types";

export const metadata = { title: "Revision queue" };

const REASON: Record<RevisionItem["reason"], string> = { failed: "Missed earlier", hinted: "Needed help", scheduled: "Spaced review", topic_review: "Topic retention check" };

export default async function RevisionPage() {
  const { me } = await getGroupContext();
  const [cur, pending, done] = await Promise.all([getCurriculum(), getRevisionQueue(me.id), getRevisionQueue(me.id, "done", 50)]);
  const now = nowMs();
  const overdue = pending.filter((r) => new Date(r.due_at).getTime() < now - 86_400_000);
  const due = pending.filter((r) => { const t = new Date(r.due_at).getTime(); return t <= now && t >= now - 86_400_000; });
  const upcoming = pending.filter((r) => new Date(r.due_at).getTime() > now);
  const recentSuccess = done.filter((r) => r.outcome === "success").length;

  const Row = ({ r }: { r: RevisionItem }) => {
    const title = r.problem_id ? cur.problemById.get(r.problem_id)?.title : `${cur.topicById.get(r.topic_id ?? "")?.title} — retake assessment`;
    const topicId = r.problem_id ? cur.topicOfProblem[r.problem_id] : r.topic_id;
    const isDue = new Date(r.due_at).getTime() <= now;
    return (
      <li className="flex flex-wrap items-center gap-3 border-t border-line py-3 first:border-0">
        <div className="min-w-0 flex-1">
          <p className="font-bold">{title}</p>
          <p className="text-xs text-muted">{cur.topicById.get(topicId ?? "")?.title} · {REASON[r.reason]} · interval {r.interval_days}d (step {r.step + 1})</p>
        </div>
        <Badge tone={new Date(r.due_at).getTime() < now - 86_400_000 ? "coral" : isDue ? "butter" : "neutral"}>{isDue ? `due ${shortDate(r.due_at)}` : relativeTime(r.due_at)}</Badge>
        {isDue && <ButtonLink size="sm" href={r.problem_id ? `/problems/${r.problem_id}?revision=${r.id}` : `/topics/${r.topic_id}/test`}>Revise</ButtonLink>}
        {isDue && <SkipButton revisionId={r.id} />}
      </li>
    );
  };

  return (
    <>
      <PageHeader eyebrow="Study" title="Revision queue"
        subtitle="Spaced repetition: missed problems return after 1 day, hinted after 3, solved after 7; each success extends the interval (1 → 3 → 7 → 16 → 35 days)." />
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Overdue" value={overdue.length} />
        <Stat label="Due today" value={due.length} />
        <Stat label="Upcoming" value={upcoming.length} />
        <Stat label="Recent successes" value={recentSuccess} hint={`of last ${done.length} reviews`} />
      </div>
      {pending.length === 0 ? (
        <EmptyState icon={<CalendarClock className="size-6" />} title="Your queue is clear">
          Attempts you miss or solve with help — and topics you complete — will be scheduled here automatically. <Link className="underline" href="/problems">Practise something</Link>.
        </EmptyState>
      ) : (
        <div className="space-y-5">
          {[...overdue, ...due].length > 0 && (
            <Card><CardTitle>Ready now</CardTitle><ul>{[...overdue, ...due].map((r) => <Row key={r.id} r={r} />)}</ul></Card>
          )}
          {upcoming.length > 0 && (
            <Card><CardTitle>Coming up</CardTitle><ul>{upcoming.slice(0, 40).map((r) => <Row key={r.id} r={r} />)}</ul></Card>
          )}
        </div>
      )}
      {done.length > 0 && (
        <Card className="mt-5">
          <CardTitle>Recently reviewed</CardTitle>
          <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
            {done.slice(0, 20).map((r) => (
              <li key={r.id} className="flex justify-between gap-2">
                <span className="truncate">{r.problem_id ? cur.problemById.get(r.problem_id)?.title : cur.topicById.get(r.topic_id ?? "")?.title}</span>
                <Badge tone={r.outcome === "success" ? "mint" : "coral"}>{r.outcome}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
