import { notFound } from "next/navigation";
import { db, getGroupContext } from "@/lib/data/session";
import { AssessmentRunner } from "@/components/assess/runner";
import { AssessmentReview } from "@/components/assess/review";
import { MODES, scopeLabel, type Assessment } from "@/lib/assessments";
import { recommend, type TopicSignal } from "@/lib/recommend";

export const metadata = { title: "Assessment" };

export default async function AssessmentPage({ params }: PageProps<"/assess/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const supabase = await db();
  const { me } = await getGroupContext();
  const { data, error } = await supabase.rpc("get_assessment", { p_id: id });
  if (error || !data) notFound();
  const a = data as Assessment;

  const [{ data: topic }, { data: track }] = await Promise.all([
    a.topicId ? supabase.from("topics").select("title").eq("id", a.topicId).maybeSingle() : Promise.resolve({ data: null }),
    a.trackId ? supabase.from("tracks").select("title").eq("id", a.trackId).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const scope = scopeLabel(a, { topic: topic?.title, track: track?.title });
  const backHref = a.topicId ? `/topics/${a.topicId}/test` : "/assess";

  if (a.status === "active") return <AssessmentRunner key={a.id} initial={a} scope={scope} />;

  // Explainable next steps from this result plus history and prerequisites.
  const topicIds = Object.keys(a.result?.byTopic ?? {});
  const [{ data: history }, { data: prereqRows }, { data: problemRows }, { data: dueRows }] = await Promise.all([
    supabase.from("question_attempts").select("topic_id, correct").eq("user_id", me.id).neq("assessment_id", a.id)
      .in("topic_id", topicIds).not("correct", "is", null).limit(2000),
    supabase.from("topic_prerequisites").select("topic_id, prerequisite_id, topics:prerequisite_id (title)").in("topic_id", topicIds),
    supabase.from("problem_topics").select("topic_id").in("topic_id", topicIds).limit(2000),
    supabase.from("question_reviews").select("due_at").eq("user_id", me.id)
      .in("question_id", a.questions.filter((q) => q.outcome?.correct === false).map((q) => q.id)).order("due_at").limit(1),
  ]);
  const prereqIds = [...new Set((prereqRows ?? []).map((r) => r.prerequisite_id as string))];
  const [{ data: prereqHistory }, { data: prereqProgress }] = await Promise.all([
    prereqIds.length ? supabase.from("question_attempts").select("topic_id, correct").eq("user_id", me.id).in("topic_id", prereqIds).not("correct", "is", null).limit(2000) : Promise.resolve({ data: [] }),
    prereqIds.length ? supabase.from("topic_progress").select("topic_id, state").eq("user_id", me.id).in("topic_id", prereqIds) : Promise.resolve({ data: [] }),
  ]);

  const tally = (rows: { topic_id: string; correct: boolean }[] | null, t: string) => {
    const mine = (rows ?? []).filter((r) => r.topic_id === t);
    return { correct: mine.filter((r) => r.correct).length, graded: mine.length };
  };
  const topicTitles: Record<string, string> = Object.fromEntries(a.questions.map((q) => [q.topicId, q.topicTitle]));
  const signals: TopicSignal[] = topicIds.map((t) => {
    const r = a.result!.byTopic[t];
    const h = tally(history as { topic_id: string; correct: boolean }[] | null, t);
    const hard = a.questions.filter((q) => q.topicId === t && q.difficulty === "hard" && q.outcome?.correct != null);
    return {
      topicId: t, title: topicTitles[t] ?? t, correct: r.correct, graded: r.graded,
      historyCorrect: h.correct, historyGraded: h.graded,
      hardCorrect: hard.filter((q) => q.outcome?.correct).length, hardGraded: hard.length,
      hasProblems: (problemRows ?? []).some((p) => p.topic_id === t),
      prereqs: (prereqRows ?? []).filter((p) => p.topic_id === t).map((p) => {
        const ph = tally(prereqHistory as { topic_id: string; correct: boolean }[] | null, p.prerequisite_id as string);
        const state = (prereqProgress ?? []).find((s) => s.topic_id === p.prerequisite_id)?.state as string | undefined;
        const title = (p.topics as unknown as { title: string } | null)?.title ?? (p.prerequisite_id as string);
        return { id: p.prerequisite_id as string, title, accuracy: ph.graded >= 3 ? Math.round((ph.correct * 100) / ph.graded) : null,
          completed: state === "completed" || state === "mastered" };
      }),
    };
  });
  const missed = a.questions.filter((q) => q.outcome?.correct === false).length;
  const firstDue = dueRows?.[0]?.due_at as string | undefined;
  const submittedAt = new Date(a.submittedAt ?? a.serverNow).getTime();
  const dueDays = firstDue ? Math.max(1, Math.round((new Date(firstDue).getTime() - submittedAt) / 86_400_000)) : null;

  return (
    <AssessmentReview a={a} scope={scope || MODES[a.mode].label} recommendations={recommend(signals, missed, dueDays)}
      topicTitles={topicTitles} backHref={backHref} />
  );
}
