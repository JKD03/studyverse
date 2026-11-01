import { nowMs } from "@/lib/clock";
import { notFound } from "next/navigation";
import { getTopicContext } from "@/lib/data/topic";
import { db } from "@/lib/data/session";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { shortDate } from "@/lib/format";
import { Quiz } from "./quiz";
import type { QuizQuestion } from "@/lib/types";

export default async function TestPage({ params }: PageProps<"/topics/[topicId]/test">) {
  const { topicId } = await params;
  const t = await getTopicContext(topicId);
  if (!t) notFound();
  const supabase = await db();
  const [{ data: questions }, { data: history }] = await Promise.all([
    supabase.from("quiz_questions").select("*").eq("topic_id", topicId).order("sort_order").order("id"),
    supabase.from("quiz_attempts").select("id, score_pct, created_at, duration_seconds").eq("topic_id", topicId).eq("user_id", t.ctx.me.id).order("created_at", { ascending: false }).limit(8),
  ]);
  const qs = (questions ?? []) as QuizQuestion[];
  if (!qs.length) return <EmptyState title="No assessment for this topic yet" />;
  const pass = t.topic.completion_requirements.quizPct ?? 65;
  const master = t.topic.mastery_requirements.quizPct ?? 80;
  const dueReview = t.revisions.find((r) => r.topic_id === topicId && new Date(r.due_at).getTime() <= nowMs());

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
      <Quiz topicId={topicId} questions={qs} passPct={pass} />
      <aside className="space-y-4">
        {dueReview && (
          <Card className="border-butter-300 bg-butter-100/60">
            <p className="font-bold text-butter-700">Topic review due</p>
            <p className="text-sm text-ink-soft">Retaking this assessment now counts as your spaced review. Pass it to extend the interval.</p>
          </Card>
        )}
        <Card>
          <p className="font-bold">How it&apos;s scored</p>
          <ul className="mt-2 space-y-1.5 text-sm text-ink-soft">
            <li>Graded on the server — answers aren&apos;t sent to your browser.</li>
            <li><Badge tone="mint">{pass}%+</Badge> counts towards completion</li>
            <li><Badge tone="butter">{master}%+</Badge> counts towards mastery</li>
            <li>XP for passing is awarded once per topic.</li>
          </ul>
        </Card>
        <Card>
          <p className="font-bold">Your attempts</p>
          {(history ?? []).length === 0 ? <p className="mt-2 text-sm text-muted">No attempts yet.</p> : (
            <ul className="mt-2 space-y-1.5 text-sm">
              {(history ?? []).map((h: { id: string; score_pct: number; created_at: string }) => (
                <li key={h.id} className="flex justify-between"><span className="text-muted">{shortDate(h.created_at)}</span><span className={h.score_pct >= pass ? "font-bold text-mint-700" : "font-bold text-coral-500"}>{h.score_pct}%</span></li>
              ))}
            </ul>
          )}
        </Card>
      </aside>
    </div>
  );
}
