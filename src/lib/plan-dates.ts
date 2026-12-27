// Plan dates: calendar days as YYYY-MM-DD, so time zones can't shift them. Safe to import in client code.
export const PLAN_WEEKS = 12;
const DAY = 86_400_000;
const utc = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const addDays = (day: string, n: number) => new Date(utc(day) + n * DAY).toISOString().slice(0, 10);

/** A real calendar date in a sensible range (typing a year passes through 0002, 0020, …). */
export function isPlanDate(day: string | null | undefined): day is string {
  if (!day || !/^20[2-9]\d-\d{2}-\d{2}$/.test(day)) return false;
  const t = utc(day);
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === day;
}

/** Where someone is in the plan. `week` is 1–12, or null until they pick a start date. */
export function planPosition(start: string | null, today: string, weeks = PLAN_WEEKS): { week: number | null; status: "unset" | "upcoming" | "active" | "finished" } {
  if (!start) return { week: null, status: "unset" };
  const days = Math.floor((utc(today) - utc(start)) / DAY);
  if (days < 0) return { week: 1, status: "upcoming" };
  const week = Math.floor(days / 7) + 1;
  return week > weeks ? { week: weeks, status: "finished" } : { week, status: "active" };
}

const fmt = (day: string, options: Intl.DateTimeFormatOptions) => new Date(utc(day)).toLocaleDateString("en-GB", { ...options, timeZone: "UTC" });
export const longDay = (day: string) => fmt(day, { day: "numeric", month: "long" });
/** "7 Dec – 13 Dec" for a week of the plan. */
export const weekDates = (start: string, week: number) =>
  [0, 6].map((d) => fmt(addDays(start, (week - 1) * 7 + d), { day: "numeric", month: "short" })).join(" – ");
export const planEnd = (start: string, weeks = PLAN_WEEKS) => addDays(start, weeks * 7 - 1);

/** Page subtitle: when it ends once there's a start date, otherwise an invitation to pick one. */
export function planSubtitle(start: string | null) {
  return `Twelve weeks at about 14 hours a week. ${start ? `You finish on ${longDay(planEnd(start))}.` : "Pick the day you start and your pet sets off."}`;
}
