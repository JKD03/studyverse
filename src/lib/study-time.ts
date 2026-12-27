// Study time per day: completed focus sessions plus minutes added or removed by hand.
import { localDay } from "./format";
import { addDays } from "./plan-dates";

/** A focus session stops counting this long after its planned end (mirrors end_session). */
export const SESSION_GRACE_MINUTES = 15;
/** Sessions shorter than this aren't recorded (mirrors end_session). */
export const SESSION_MIN_MINUTES = 5;
/** The tracker's timer is open-ended, so it asks for the longest session the server allows. */
export const TRACKER_SESSION_MINUTES = 180;

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

export interface SessionRow { user_id: string; ended_at: string | null; duration_minutes: number | null }
export interface EntryRow { user_id: string; day: string; minutes: number }

/** The Monday-to-Sunday week containing `today`, and today's place in it (0 = Monday). */
export function weekOf(today: string): { days: string[]; todayIndex: number } {
  const todayIndex = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  return { days: Array.from({ length: 7 }, (_, i) => addDays(today, i - todayIndex)), todayIndex };
}

/** Minutes studied on each of `days`. Sessions belong to the day they ended, in the person's own time zone. */
export function minutesByDay(userId: string, timeZone: string, days: string[], sessions: SessionRow[], entries: EntryRow[]): number[] {
  const total = new Map(days.map((d) => [d, 0]));
  const add = (day: string, minutes: number) => { if (total.has(day)) total.set(day, total.get(day)! + minutes); };
  for (const s of sessions) if (s.user_id === userId && s.ended_at) add(localDay(s.ended_at, timeZone), s.duration_minutes ?? 0);
  for (const e of entries) if (e.user_id === userId) add(e.day, e.minutes);
  return days.map((d) => Math.max(0, total.get(d)!));
}

/** Seconds a running session has earned so far, up to the point where the server stops counting. */
export function runningSeconds(session: { startedAt: string; plannedMinutes: number } | null, now: number): number {
  if (!session || !now) return 0;
  const elapsed = Math.floor((now - Date.parse(session.startedAt)) / 1000);
  return Math.min(Math.max(0, elapsed), (session.plannedMinutes + SESSION_GRACE_MINUTES) * 60);
}

/** "1h 05m" */
export function hoursMinutes(seconds: number): string {
  const m = Math.floor(seconds / 60);
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}
