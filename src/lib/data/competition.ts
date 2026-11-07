import "server-only";
import { db } from "./session";
import { COMPETITIVE_EVENTS, type AttemptRow, type Difficulty, type QuizRow, type XpRow } from "@/lib/competition";
import { buildCompetition, type CompetitionData } from "@/lib/competition-view";
import type { Curriculum } from "./curriculum";
import type { LeaderboardRow, LearningState, Profile, TopicProgress } from "@/lib/types";

export { HEATMAP_WEEKS, type CompetitionData, type Competitor } from "@/lib/competition-view";

const PAGE = 1000;
const MAX_ROWS = 20_000;

/** PostgREST caps responses at 1,000 rows; read every page (up to a sane ceiling). */
async function readAll<T>(page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    out.push(...(data ?? []));
    if (!data || data.length < PAGE) break;
  }
  return out;
}

/**
 * Everything the battle, charts and heatmap show, computed from the group's real records under
 * the caller's RLS (xp_events, problem_attempts, quiz_attempts and topic_progress are visible to
 * groupmates). Points come only from server-awarded, deduplicated XP events.
 */
export async function getCompetition(args: {
  members: Pick<Profile, "id" | "display_name" | "avatar_id" | "cosmetics">[];
  meId: string; board: LeaderboardRow[]; progress: TopicProgress[]; cur: Curriculum; now: Date;
}): Promise<CompetitionData> {
  const { members, meId, board, progress, cur, now } = args;
  const ids = members.map((m) => m.id);
  const supabase = await db();

  const [xp, attempts, quizzes, rules] = await Promise.all([
    readAll<XpRow>((a, b) => supabase.from("xp_events").select("user_id, event_type, points, created_at")
      .in("user_id", ids).in("event_type", [...COMPETITIVE_EVENTS]).order("created_at").range(a, b)),
    readAll<AttemptRow>((a, b) => supabase.from("problem_attempts").select("user_id, problem_id, result, attempted_at")
      .in("user_id", ids).order("attempted_at").range(a, b)),
    readAll<QuizRow>((a, b) => supabase.from("quiz_attempts").select("user_id, correct, total, created_at")
      .in("user_id", ids).order("created_at").range(a, b)),
    supabase.from("xp_rules").select("event_type, points, description, enabled").in("event_type", [...COMPETITIVE_EVENTS]).eq("enabled", true),
  ]);

  const doneStates: LearningState[] = ["completed", "mastered"];
  const completed = new Map<string, Set<string>>();
  for (const p of progress) if (doneStates.includes(p.state)) completed.set(p.user_id, (completed.get(p.user_id) ?? new Set()).add(p.topic_id));

  return buildCompetition({
    members: members.map((m) => {
      const row = board.find((r) => r.user_id === m.id);
      return {
        id: m.id, name: m.display_name, avatarId: m.avatar_id, accessory: m.cosmetics?.accessory ?? null,
        level: row?.level ?? 1, lifetimeXp: row?.lifetime_xp ?? 0, streak: row?.current_streak ?? 0, bestStreak: row?.longest_streak ?? 0,
      };
    }),
    meId, xp, attempts, quizzes, now,
    rules: (rules.data ?? []) as { event_type: string; points: number; description: string }[],
    difficultyOf: (id) => cur.problemById.get(id)?.difficulty as Difficulty | undefined,
    tracks: cur.tracks.map((t) => ({ id: t.id, code: t.code, title: t.title, topicIds: cur.topicsByTrack(t.id).map((x) => x.id) })),
    completed,
    totalTopics: cur.topics.length,
  });
}
