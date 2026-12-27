import "server-only";
import { db, type GroupContext } from "./session";
import { localDay } from "@/lib/format";
import { addDays, isPlanDate, planPosition } from "@/lib/plan-dates";
import { NO_PROGRESS, type RoadmapProgress } from "@/lib/roadmap";
import { minutesByDay, weekOf, type EntryRow, type SessionRow } from "@/lib/study-time";
import type { Person, StudyWeek } from "@/components/roadmap/types";
import type { StudySession } from "@/lib/types";

/** Solved problems and ticks for you and your partner, by user id. */
export async function getRoadmapProgress(): Promise<(userId: string | undefined) => RoadmapProgress> {
  const supabase = await db();
  const { data, error } = await supabase.rpc("roadmap_progress");
  if (error) throw new Error(`Failed to load the roadmap: ${error.message}`);
  const raw = (data ?? {}) as Record<string, { solved: string[]; ticks: string[] }>;
  return (id) => (id && raw[id] ? { solved: new Set(raw[id].solved), ticks: new Set(raw[id].ticks) } : NO_PROGRESS);
}

export const person = (p: GroupContext["me"]): Person => ({ name: p.display_name, avatarId: p.avatar_id, accessory: p.cosmetics?.accessory ?? null });
export const planStart = (p: GroupContext["me"] | null) => (isPlanDate(p?.preferences.planStart) ? p!.preferences.planStart! : null);

/** Where you and your partner each are in the 12 weeks, by your own calendars. */
export function planWeeksFor(ctx: GroupContext, now: number) {
  const at = (p: GroupContext["me"]) => planPosition(planStart(p), localDay(new Date(now), p.timezone));
  return { me: at(ctx.me), partner: ctx.partner ? at(ctx.partner) : null };
}

/** This week's study time for both of you. Row-level security hides a partner who keeps their study status private. */
export async function getStudyWeek(ctx: GroupContext, now: number): Promise<StudyWeek> {
  const supabase = await db();
  const ids = ctx.members.map((m) => m.id);
  const { days, todayIndex } = weekOf(localDay(new Date(now), ctx.me.timezone));
  // A day's slack either side covers every time zone; minutesByDay() assigns the exact days.
  const from = `${addDays(days[0], -1)}T00:00:00Z`;
  const [sessions, entries, active] = await Promise.all([
    supabase.from("study_sessions").select("user_id, ended_at, duration_minutes").in("user_id", ids).eq("status", "completed").gte("ended_at", from),
    supabase.from("study_time_entries").select("user_id, day, minutes").in("user_id", ids).gte("day", days[0]).lte("day", days[6]),
    supabase.from("study_sessions").select("id, user_id, started_at, planned_minutes").in("user_id", ids).eq("status", "active"),
  ]);
  for (const r of [sessions, entries, active]) if (r.error) throw new Error(`Failed to load study time: ${r.error.message}`);
  const minutes = (p: GroupContext["me"]) => minutesByDay(p.id, p.timezone, days, sessions.data as SessionRow[], entries.data as EntryRow[]);
  const running = (id: string) => {
    const s = (active.data as Pick<StudySession, "id" | "user_id" | "started_at" | "planned_minutes">[]).find((x) => x.user_id === id);
    return s ? { id: s.id, startedAt: s.started_at, plannedMinutes: s.planned_minutes } : null;
  };
  const partner = ctx.partner;
  return {
    days, todayIndex, minutes: minutes(ctx.me), running: running(ctx.me.id), shared: ctx.me.preferences.showStudyStatus !== false,
    partner: partner && {
      private: partner.preferences.showStudyStatus === false, minutes: minutes(partner), running: running(partner.id),
    },
  };
}
