// Competition maths, kept pure so it can be unit-tested. All inputs are rows the server already
// recorded (xp_events, problem_attempts, quiz_attempts): nothing here awards or invents points.

/**
 * Competition points are XP from problem solving, assessments and mock interviews only. Reading
 * notes, focus time, roadmap milestones, challenges and achievement bonuses still earn XP, but
 * they don't move the battle. Every event is unique per user (xp_events dedupe key), so re-solving
 * a problem or resubmitting a test can never score twice.
 */
export const COMPETITIVE_EVENTS = [
  "solve_easy", "solve_medium", "solve_hard",
  "assisted_easy", "assisted_medium", "assisted_hard",
  "revision_success",
  "quiz_pass", "quiz_perfect", "personal_best", "mastery_test", "track_test", "mixed_test", "question_review",
  "mock_complete", "mock_review",
] as const;
const COMPETITIVE = new Set<string>(COMPETITIVE_EVENTS);
export const isCompetitive = (eventType: string) => COMPETITIVE.has(eventType);

export interface XpRow { user_id: string; event_type: string; points: number; created_at: string }
export interface AttemptRow { user_id: string; problem_id: string; result: string; attempted_at: string }
export interface QuizRow { user_id: string; correct: number; total: number; created_at: string }

/** [from, to) in UTC. `from: null` means all time. */
export interface Period { from: Date | null; to: Date }
export interface Week { from: Date; to: Date }

const DAY = 86_400_000;
const inPeriod = (iso: string, p: Period) => {
  const t = new Date(iso).getTime();
  return (p.from === null || t >= p.from.getTime()) && t < p.to.getTime();
};

/** The existing weekly rules: weeks start Monday 00:00 UTC (same as the leaderboard's weekly XP). */
export function weekStartUtc(now: Date): Date {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d;
}

export function currentWeek(now: Date): Week {
  const from = weekStartUtc(now);
  return { from, to: new Date(from.getTime() + 7 * DAY) };
}

export function previousWeek(now: Date): Week {
  const to = weekStartUtc(now);
  return { from: new Date(to.getTime() - 7 * DAY), to };
}

export function competitionPoints(rows: XpRow[], userId: string, period: Period): number {
  let sum = 0;
  for (const r of rows) if (r.user_id === userId && isCompetitive(r.event_type) && inPeriod(r.created_at, period)) sum += r.points;
  return sum;
}

const SOLVED = new Set(["solved", "solved_with_hints"]);

/** First time each problem was solved, per user. Later re-solves don't count again. */
export function firstSolves(attempts: AttemptRow[]): Map<string, Map<string, string>> {
  const out = new Map<string, Map<string, string>>();
  for (const a of attempts) {
    if (!SOLVED.has(a.result)) continue;
    const mine = out.get(a.user_id) ?? new Map<string, string>();
    const prev = mine.get(a.problem_id);
    if (!prev || a.attempted_at < prev) mine.set(a.problem_id, a.attempted_at);
    out.set(a.user_id, mine);
  }
  return out;
}

export type Difficulty = "easy" | "medium" | "hard";
export interface SolvedCount { easy: number; medium: number; hard: number; total: number }

export function solvedIn(first: Map<string, Map<string, string>>, userId: string, period: Period, difficultyOf: (problemId: string) => Difficulty | undefined): SolvedCount {
  const c: SolvedCount = { easy: 0, medium: 0, hard: 0, total: 0 };
  for (const [problemId, at] of first.get(userId) ?? []) {
    if (!inPeriod(at, period)) continue;
    const d = difficultyOf(problemId);
    if (d) c[d]++;
    c.total++;
  }
  return c;
}

/** Share of attempts that ended solved (with or without hints). */
export function solveRate(attempts: AttemptRow[], userId: string, period: Period): { solved: number; attempts: number; pct: number | null } {
  let solved = 0, total = 0;
  for (const a of attempts) {
    if (a.user_id !== userId || !inPeriod(a.attempted_at, period)) continue;
    total++;
    if (SOLVED.has(a.result)) solved++;
  }
  return { solved, attempts: total, pct: total ? Math.round((solved * 100) / total) : null };
}

/** Correct answers ÷ answered questions in scored topic tests. */
export function testAccuracy(rows: QuizRow[], userId: string, period: Period): { correct: number; total: number; pct: number | null } {
  let correct = 0, total = 0;
  for (const r of rows) {
    if (r.user_id !== userId || !inPeriod(r.created_at, period)) continue;
    correct += r.correct;
    total += r.total;
  }
  return { correct, total, pct: total ? Math.round((correct * 100) / total) : null };
}

/** Standard competition ranking: equal scores share a rank ("1, 1"), the next rank skips. */
export function rankBy<T extends { id: string; points: number }>(players: T[]): Map<string, number> {
  const sorted = [...players].sort((a, b) => b.points - a.points);
  const ranks = new Map<string, number>();
  sorted.forEach((p, i) => ranks.set(p.id, i > 0 && p.points === sorted[i - 1].points ? ranks.get(sorted[i - 1].id)! : i + 1));
  return ranks;
}

export interface DayPoint { day: string; points: number | null; solved: number | null }

/**
 * One entry per UTC day in [from, to). Days that haven't happened yet are null (not zero), so a
 * chart never draws a flat line into the future.
 */
export function dailySeries(rows: XpRow[], first: Map<string, Map<string, string>>, userId: string, from: Date, days: number, now: Date): DayPoint[] {
  const out: DayPoint[] = [];
  const idx = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const d = new Date(from.getTime() + i * DAY).toISOString().slice(0, 10);
    const future = from.getTime() + i * DAY > now.getTime();
    idx.set(d, i);
    out.push({ day: d, points: future ? null : 0, solved: future ? null : 0 });
  }
  for (const r of rows) {
    if (r.user_id !== userId || !isCompetitive(r.event_type)) continue;
    const i = idx.get(r.created_at.slice(0, 10));
    if (i !== undefined && out[i].points !== null) out[i].points! += r.points;
  }
  for (const at of first.get(userId)?.values() ?? []) {
    const i = idx.get(new Date(at).toISOString().slice(0, 10));
    if (i !== undefined && out[i].solved !== null) out[i].solved! += 1;
  }
  return out;
}

export interface HeatDay { day: string; attempts: number; solved: number; points: number }

/** Daily activity for the heatmap: problem attempts, first solves and competition points. */
export function activityDays(rows: XpRow[], attempts: AttemptRow[], first: Map<string, Map<string, string>>, userId: string, from: Date, to: Date): HeatDay[] {
  const map = new Map<string, HeatDay>();
  for (let t = from.getTime(); t < to.getTime(); t += DAY) {
    const day = new Date(t).toISOString().slice(0, 10);
    map.set(day, { day, attempts: 0, solved: 0, points: 0 });
  }
  for (const a of attempts) if (a.user_id === userId) { const d = map.get(new Date(a.attempted_at).toISOString().slice(0, 10)); if (d) d.attempts++; }
  for (const at of first.get(userId)?.values() ?? []) { const d = map.get(new Date(at).toISOString().slice(0, 10)); if (d) d.solved++; }
  for (const r of rows) if (r.user_id === userId && isCompetitive(r.event_type)) { const d = map.get(new Date(r.created_at).toISOString().slice(0, 10)); if (d) d.points += r.points; }
  return [...map.values()];
}

export const formatRange = (p: Week) => {
  const fmt = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });
  return `${fmt.format(p.from)} – ${fmt.format(new Date(p.to.getTime() - DAY))}`;
};
