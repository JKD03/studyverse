import "server-only";
import { cache } from "react";
import { db, getGroupContext } from "./session";
import { getCurriculum } from "./curriculum";
import type { Attempt, RevisionItem, TopicProgress, UserNote } from "@/lib/types";

/** Everything the topic module needs, loaded once per request and shared by its layout and tabs. */
export const getTopicContext = cache(async (topicId: string) => {
  const [ctx, cur] = await Promise.all([getGroupContext(), getCurriculum()]);
  const topic = cur.topicById.get(topicId);
  if (!topic) return null;
  const track = cur.trackById.get(topic.track_id)!;
  const links = cur.problemsByTopic[topicId] ?? [];
  const problemIds = links.map((l) => l.problem_id);
  const ids = ctx.members.map((m) => m.id);
  const supabase = await db();

  const [progressRes, checklistRes, attemptsRes, notesRes, revisionsRes] = await Promise.all([
    supabase.from("topic_progress").select("*").eq("topic_id", topicId).in("user_id", ids),
    supabase.from("topic_checklist").select("item_index").eq("topic_id", topicId).eq("user_id", ctx.me.id),
    problemIds.length
      ? supabase.from("problem_attempts").select("*").eq("user_id", ctx.me.id).in("problem_id", problemIds).order("attempted_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase.from("user_notes").select("*").eq("topic_id", topicId).order("updated_at", { ascending: false }),
    supabase.from("revision_queue").select("*").eq("user_id", ctx.me.id).eq("status", "pending")
      .or(`topic_id.eq.${topicId}${problemIds.length ? `,problem_id.in.(${problemIds.join(",")})` : ""}`).order("due_at"),
  ]);

  const progress = (progressRes.data ?? []) as TopicProgress[];
  const attempts = (attemptsRes.data ?? []) as Attempt[];
  const latestByProblem = new Map<string, Attempt>();
  const solved = new Set<string>();
  const independent = new Set<string>();
  for (const a of attempts) {
    if (!latestByProblem.has(a.problem_id)) latestByProblem.set(a.problem_id, a);
    if (a.result === "solved" || a.result === "solved_with_hints") solved.add(a.problem_id);
    if (a.independent) independent.add(a.problem_id);
  }

  return {
    ctx, cur, topic, track, links,
    mine: progress.find((p) => p.user_id === ctx.me.id) ?? null,
    partnerProgress: ctx.partner ? progress.find((p) => p.user_id === ctx.partner!.id) ?? null : null,
    checked: new Set(((checklistRes.data ?? []) as { item_index: number }[]).map((r) => r.item_index)),
    attempts, latestByProblem, solved, independent,
    notes: (notesRes.data ?? []) as UserNote[],
    revisions: (revisionsRes.data ?? []) as RevisionItem[],
    coreTotal: links.filter((l) => l.is_core).length,
    coreSolved: links.filter((l) => l.is_core && solved.has(l.problem_id)).length,
    coreIndependent: links.filter((l) => l.is_core && independent.has(l.problem_id)).length,
  };
});

export type TopicContext = NonNullable<Awaited<ReturnType<typeof getTopicContext>>>;
