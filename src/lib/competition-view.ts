// Assembles the dashboard's competition view model from raw rows. Pure: the server loader feeds it
// database rows, and the browser-test fixture feeds it sample rows, through the same code.
import {
  COMPETITIVE_EVENTS, activityDays, competitionPoints, currentWeek, dailySeries, firstSolves, formatRange, previousWeek, rankBy, solveRate,
  solvedIn, testAccuracy, type AttemptRow, type DayPoint, type Difficulty, type HeatDay, type Period, type QuizRow, type SolvedCount, type XpRow,
} from "./competition";
import { relativeTime } from "./format";

const DAY = 86_400_000;
export const HEATMAP_WEEKS = 26;

export interface PeriodStats {
  points: number;
  rank: number;
  solved: SolvedCount;
  accuracy: { pct: number | null; correct: number; total: number };
  solveRate: { pct: number | null; solved: number; attempts: number };
}

export interface Competitor {
  id: string;
  name: string;
  avatarId: string | null;
  accessory: string | null;
  isMe: boolean;
  level: number;
  lifetimeXp: number;
  streak: number;
  bestStreak: number;
  roadmapPct: number;
  week: PeriodStats;
  all: PeriodStats;
  /** Rank in the previous week, for "up from #2". */
  lastWeekRank: number;
  lastWeekPoints: number;
  series: { week: DayPoint[]; month: DayPoint[] };
  heat: HeatDay[];
  /** Roadmap completion per track, 0–100, in track order. */
  skills: number[];
}

export interface CompetitionData {
  players: Competitor[];
  week: { label: string; from: string; to: string; daysLeft: number };
  lastPoints: { who: string; at: string; ago: string; event: string } | null;
  tracks: { id: string; code: string; title: string }[];
  rules: { event_type: string; points: number; description: string }[];
  heatFrom: string;
}

export interface CompetitionInput {
  members: { id: string; name: string; avatarId: string | null; accessory: string | null; level: number; lifetimeXp: number; streak: number; bestStreak: number }[];
  meId: string;
  xp: XpRow[];
  attempts: AttemptRow[];
  quizzes: QuizRow[];
  rules: { event_type: string; points: number; description: string }[];
  difficultyOf: (problemId: string) => Difficulty | undefined;
  /** Track list with each member's completed-topic ids. */
  tracks: { id: string; code: string; title: string; topicIds: string[] }[];
  completed: Map<string, Set<string>>;
  totalTopics: number;
  now: Date;
}

export function buildCompetition(i: CompetitionInput): CompetitionData {
  const { members, meId, xp, attempts, quizzes, now } = i;
  const ids = members.map((m) => m.id);
  const week = currentWeek(now);
  const last = previousWeek(now);
  const allTime: Period = { from: null, to: new Date(now.getTime() + 1) };
  const first = firstSolves(attempts);

  const stats = (id: string, p: Period) => ({
    points: competitionPoints(xp, id, p),
    solved: solvedIn(first, id, p, i.difficultyOf),
    accuracy: testAccuracy(quizzes, id, p),
    solveRate: solveRate(attempts, id, p),
  });
  const weekStats = new Map(ids.map((id) => [id, stats(id, week)]));
  const allStats = new Map(ids.map((id) => [id, stats(id, allTime)]));
  const lastPts = new Map(ids.map((id) => [id, competitionPoints(xp, id, last)]));
  const rankWeek = rankBy(ids.map((id) => ({ id, points: weekStats.get(id)!.points })));
  const rankAll = rankBy(ids.map((id) => ({ id, points: allStats.get(id)!.points })));
  const rankLast = rankBy(ids.map((id) => ({ id, points: lastPts.get(id)! })));

  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const monthFrom = new Date(today - 29 * DAY);
  const heatEnd = new Date(today + DAY);
  // Start the heatmap on a Monday so columns are whole weeks.
  const heatFrom = new Date(week.from.getTime() - (HEATMAP_WEEKS - 1) * 7 * DAY);

  const players: Competitor[] = members.map((m) => {
    const done = i.completed.get(m.id) ?? new Set<string>();
    return {
      id: m.id, name: m.name, avatarId: m.avatarId, accessory: m.accessory, isMe: m.id === meId,
      level: m.level, lifetimeXp: m.lifetimeXp, streak: m.streak, bestStreak: m.bestStreak,
      roadmapPct: i.totalTopics ? Math.round((done.size * 100) / i.totalTopics) : 0,
      week: { ...weekStats.get(m.id)!, rank: rankWeek.get(m.id)! },
      all: { ...allStats.get(m.id)!, rank: rankAll.get(m.id)! },
      lastWeekRank: rankLast.get(m.id)!, lastWeekPoints: lastPts.get(m.id)!,
      series: { week: dailySeries(xp, first, m.id, week.from, 7, now), month: dailySeries(xp, first, m.id, monthFrom, 30, now) },
      heat: activityDays(xp, attempts, first, m.id, heatFrom, heatEnd),
      skills: i.tracks.map((t) => (t.topicIds.length ? Math.round((t.topicIds.filter((x) => done.has(x)).length * 100) / t.topicIds.length) : 0)),
    };
  }).sort((a, b) => Number(b.isMe) - Number(a.isMe));

  const latest = xp.reduce<XpRow | undefined>((acc, r) => (!acc || r.created_at > acc.created_at ? r : acc), undefined);
  return {
    players,
    week: { label: formatRange(week), from: week.from.toISOString(), to: week.to.toISOString(), daysLeft: Math.max(0, Math.ceil((week.to.getTime() - now.getTime()) / DAY)) },
    lastPoints: latest ? {
      who: latest.user_id === meId ? "You" : members.find((m) => m.id === latest.user_id)?.name ?? "Partner",
      at: latest.created_at, ago: relativeTime(latest.created_at, now.getTime()), event: latest.event_type,
    } : null,
    tracks: i.tracks.map((t) => ({ id: t.id, code: t.code, title: t.title })),
    rules: [...i.rules].sort((a, b) => COMPETITIVE_EVENTS.indexOf(a.event_type as never) - COMPETITIVE_EVENTS.indexOf(b.event_type as never)),
    heatFrom: heatFrom.toISOString(),
  };
}
