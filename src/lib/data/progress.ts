import "server-only";
import { db } from "./session";
import type {
  Attempt, ChallengeView, LeaderboardRow, LearningState, RevisionItem, TopicProgress, TopicStanding, XpEvent,
} from "@/lib/types";

const num = (v: unknown) => Number(v ?? 0);

export async function getLeaderboard(): Promise<LeaderboardRow[]> {
  const supabase = await db();
  const { data, error } = await supabase.rpc("group_leaderboard");
  if (error) throw new Error(error.message);
  return ((data ?? []) as Record<string, unknown>[]).map((r) => ({
    ...(r as unknown as LeaderboardRow),
    lifetime_xp: num(r.lifetime_xp), weekly_xp: num(r.weekly_xp), level: num(r.level),
    solved: num(r.solved), independent_solved: num(r.independent_solved), attempts: num(r.attempts),
    topics_completed: num(r.topics_completed), topics_mastered: num(r.topics_mastered),
    current_streak: num(r.current_streak), longest_streak: num(r.longest_streak), revision_streak: num(r.revision_streak),
  }));
}

export async function getTopicStandings(topicId: string): Promise<TopicStanding[]> {
  const supabase = await db();
  const { data, error } = await supabase.rpc("topic_leaderboard", { p_topic: topicId });
  if (error) throw new Error(error.message);
  return ((data ?? []) as Record<string, unknown>[]).map((r) => ({
    user_id: String(r.user_id), xp: num(r.xp), attempted: num(r.attempted), solved: num(r.solved),
    independent_solved: num(r.independent_solved), attempts: num(r.attempts), state: r.state as LearningState,
    mastery_score: num(r.mastery_score), quiz_best_pct: r.quiz_best_pct === null ? null : num(r.quiz_best_pct),
    core_total: num(r.core_total),
  }));
}

export interface CompareCell {
  user_id: string;
  topic_id: string;
  state: LearningState;
  mastery_score: number;
  xp: number;
  solved: number;
  independent_solved: number;
}

export async function getCompareGrid(): Promise<CompareCell[]> {
  const supabase = await db();
  const { data, error } = await supabase.rpc("compare_topics");
  if (error) throw new Error(error.message);
  return ((data ?? []) as Record<string, unknown>[]).map((r) => ({
    user_id: String(r.user_id), topic_id: String(r.topic_id), state: r.state as LearningState,
    mastery_score: num(r.mastery_score), xp: num(r.xp), solved: num(r.solved), independent_solved: num(r.independent_solved),
  }));
}

export async function getProgress(userIds: string[]): Promise<TopicProgress[]> {
  if (!userIds.length) return [];
  const supabase = await db();
  const { data } = await supabase.from("topic_progress").select("*").in("user_id", userIds);
  return (data ?? []) as TopicProgress[];
}

export function statesFor(progress: TopicProgress[], userId: string): Record<string, LearningState> {
  const out: Record<string, LearningState> = {};
  for (const p of progress) if (p.user_id === userId) out[p.topic_id] = p.state;
  return out;
}

export async function getRevisionQueue(userId: string, status: "pending" | "done" = "pending", limit = 200): Promise<RevisionItem[]> {
  const supabase = await db();
  const q = supabase.from("revision_queue").select("*").eq("user_id", userId).eq("status", status);
  const { data } = await (status === "pending" ? q.order("due_at") : q.order("completed_at", { ascending: false })).limit(limit);
  return (data ?? []) as RevisionItem[];
}

export async function getAttempts(userId: string, opts: { problemId?: string; limit?: number; since?: string } = {}): Promise<Attempt[]> {
  const supabase = await db();
  let q = supabase.from("problem_attempts").select("*").eq("user_id", userId);
  if (opts.problemId) q = q.eq("problem_id", opts.problemId);
  if (opts.since) q = q.gte("attempted_at", opts.since);
  const { data } = await q.order("attempted_at", { ascending: false }).limit(opts.limit ?? 1000);
  return (data ?? []) as Attempt[];
}

export async function getXpEvents(userIds: string[], limit = 50): Promise<XpEvent[]> {
  const supabase = await db();
  const { data } = await supabase.from("xp_events").select("*").in("user_id", userIds)
    .order("created_at", { ascending: false }).limit(limit);
  return (data ?? []) as XpEvent[];
}

export async function getChallenges(): Promise<ChallengeView[]> {
  const supabase = await db();
  await supabase.rpc("ensure_weekly_challenges");
  const { data, error } = await supabase.rpc("get_challenges");
  if (error) return [];
  return (data ?? []) as ChallengeView[];
}

export async function getStreaks(userId?: string) {
  const supabase = await db();
  const { data } = await supabase.rpc("get_streaks", userId ? { p_user: userId } : {});
  return (data ?? { current: 0, longest: 0, revisionCurrent: 0, revisionLongest: 0, activeDays: [] }) as {
    current: number; longest: number; revisionCurrent: number; revisionLongest: number; activeDays: string[];
  };
}

export function isoWeekStart(d = new Date()): Date {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = (x.getUTCDay() + 6) % 7; // Monday = 0
  x.setUTCDate(x.getUTCDate() - day);
  return x;
}
