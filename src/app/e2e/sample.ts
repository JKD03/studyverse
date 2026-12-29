// SAMPLE DATA for browser tests only (/e2e/* routes, enabled with E2E_FIXTURES=1). Fictional
// players and activity, generated deterministically and pushed through the same buildCompetition()
// the real dashboard uses, so layout and charts are exercised without a database or real accounts.
import { BookOpen, Award, BarChart3, CalendarClock, ClipboardCheck, Code2, Coffee, Flame, Gauge, Library, Map as MapIcon, Mic, Sparkles, Target, Timer } from "lucide-react";
import { buildCompetition } from "@/lib/competition-view";
import type { AttemptRow, QuizRow, XpRow } from "@/lib/competition";
import type { DashboardData } from "@/components/dashboard/types";

export type FixtureState = "battle" | "solo" | "empty" | "leading";

const DAY = 86_400_000;
const RULES = [
  { event_type: "solve_easy", points: 10, description: "First independent solve of an easy problem" },
  { event_type: "solve_medium", points: 20, description: "First independent solve of a medium problem" },
  { event_type: "solve_hard", points: 40, description: "First independent solve of a hard problem" },
  { event_type: "quiz_pass", points: 25, description: "Passed a topic assessment (once per topic)" },
];
const TRACKS = [
  ["dsa", "A", "Data structures & algorithms", 32], ["hld", "B", "High-level design", 19], ["lld", "C", "Low-level design", 13],
  ["db", "D", "Databases & SQL", 10], ["cs", "E", "OS & networking", 12], ["swe", "F", "Software engineering", 10],
  ["proj", "G", "Projects & production", 8], ["int", "H", "Interview readiness", 9],
] as const;

/** Small deterministic PRNG so screenshots are stable run to run. */
function rng(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function activity(userId: string, seed: number, now: Date, intensity: number) {
  const r = rng(seed);
  const xp: XpRow[] = [], attempts: AttemptRow[] = [], quizzes: QuizRow[] = [];
  let n = 0;
  for (let d = 180; d >= 0; d--) {
    if (r() > intensity) continue;
    const day = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - d * DAY;
    const count = 1 + Math.floor(r() * 3);
    for (let k = 0; k < count; k++) {
      const at = new Date(day + (9 + k * 2) * 3_600_000 + Math.floor(r() * 3_000_000));
      if (at > now) continue;
      const diff = r() < 0.45 ? "easy" : r() < 0.8 ? "medium" : "hard";
      const id = `${userId}-${diff}-${n++}`;
      const solved = r() < 0.72;
      attempts.push({ user_id: userId, problem_id: id, result: solved ? "solved" : "failed", attempted_at: at.toISOString() });
      if (solved) xp.push({ user_id: userId, event_type: `solve_${diff}`, points: { easy: 10, medium: 20, hard: 40 }[diff], created_at: at.toISOString() });
    }
    if (r() < 0.12) {
      const at = new Date(day + 20 * 3_600_000);
      if (at > now) continue;
      const correct = 6 + Math.floor(r() * 6);
      quizzes.push({ user_id: userId, correct, total: 12, created_at: at.toISOString() });
      if (correct >= 9) xp.push({ user_id: userId, event_type: "quiz_pass", points: 25, created_at: at.toISOString() });
    }
  }
  return { xp, attempts, quizzes };
}

export function sampleDashboard(state: FixtureState, now = new Date()): DashboardData {
  const solo = state === "solo";
  const empty = state === "empty";
  const a = empty ? { xp: [], attempts: [], quizzes: [] } : activity("me", 7, now, 0.62);
  const b = empty || solo ? { xp: [], attempts: [], quizzes: [] } : activity("rival", 21, now, 0.55);
  if (state === "leading") {
    a.xp.push({ user_id: "me", event_type: "solve_hard", points: 500, created_at: now.toISOString() });
  }
  const tracks = TRACKS.map(([id, code, title, n]) => ({ id, code, title, topicIds: Array.from({ length: n }, (_, i) => `${id}-${i}`) }));
  const completed = new Map<string, Set<string>>([
    ["me", new Set(empty ? [] : tracks.flatMap((t, i) => t.topicIds.slice(0, [11, 6, 3, 6, 4, 5, 1, 2][i])))],
    ["rival", new Set(empty || solo ? [] : tracks.flatMap((t, i) => t.topicIds.slice(0, [8, 9, 5, 3, 6, 2, 3, 1][i])))],
  ]);
  const members = [
    { id: "me", name: "Sample learner", avatarId: "hamster", accessory: null, level: empty ? 1 : 7, lifetimeXp: empty ? 0 : 1240, streak: empty ? 0 : 5, bestStreak: empty ? 0 : 12 },
    ...(solo ? [] : [{ id: "rival", name: "Sample partner", avatarId: "fox", accessory: null, level: empty ? 1 : 8, lifetimeXp: empty ? 0 : 1380, streak: empty ? 0 : 3, bestStreak: empty ? 0 : 9 }]),
  ];
  const competition = buildCompetition({
    members, meId: "me", now, rules: RULES,
    xp: [...a.xp, ...b.xp], attempts: [...a.attempts, ...b.attempts], quizzes: [...a.quizzes, ...b.quizzes],
    difficultyOf: (id) => (id.includes("-hard-") ? "hard" : id.includes("-medium-") ? "medium" : "easy"),
    tracks, completed, totalTopics: tracks.reduce((s, t) => s + t.topicIds.length, 0),
  });
  const [me, rival] = competition.players;
  const gap = rival ? me.week.points - rival.week.points : 0;

  return {
    me: { id: "me", name: "Sample learner" },
    greeting: "Good evening",
    motivation: !rival ? "Invite your partner to start the battle." : empty ? "Fresh week, empty scoreboard. The first problem solved takes the lead."
      : gap >= 0 ? `You're ${gap} points ahead of ${rival.name} this week.` : `${rival.name} is ${-gap} points ahead this week.`,
    streak: { current: me.streak, best: me.bestStreak },
    competition,
    defaultPeriod: "week",
    hidden: [],
    studying: null,
    stats: [
      { label: "Problems solved", value: String(me.all.solved.total), hint: `+${me.week.solved.total} this week`, href: "/problems", icon: Code2 },
      { label: "Accuracy", value: me.all.accuracy.pct === null ? "—" : `${me.all.accuracy.pct}%`, hint: "test answers", href: "/assess", icon: Target },
      { label: "Weekly XP", value: String(me.week.points), hint: "competition pts", href: "/leaderboard", icon: Sparkles },
      { label: "Lifetime XP", value: me.lifetimeXp.toLocaleString("en"), hint: `level ${me.level}`, href: "/analytics", icon: BarChart3 },
      { label: "Study time", value: empty ? "0m" : "3h 30m", hint: "focus sessions this week", href: "/history", icon: Timer },
      { label: "Streak", value: `${me.streak}d`, hint: `best ${me.bestStreak} days`, href: "/history", icon: Flame },
      { label: "Roadmap", value: `${me.roadmapPct}%`, hint: "of 113 topics", href: "/roadmap", icon: MapIcon },
      { label: "Assessments", value: empty ? "0" : "14", hint: "tests completed", href: "/assess", icon: Award },
    ],
    quests: [
      { label: "Solve 2 problems", value: empty ? 0 : 1, target: 2, href: "/problems" },
      { label: "Clear 3 revisions", value: empty ? 0 : 3, target: 3, href: "/revision" },
      { label: "25 minutes of focus", value: empty ? 0 : 10, target: 25, href: "/study-room" },
    ],
    plan: "Today's plan: 3 reviews, 2 problems and about 30 minutes of reading.",
    next: { id: "two-pointers", title: "Two pointers", reason: "Continue where you left off", state: "learning", mastery: 40, lastVisited: "2 days ago", estimatedHours: 3, track: { code: "A", title: "DSA", color: "#f9cfdc" } },
    moreRecs: [{ id: "caching", title: "Caching", reason: "Unlocked by Load balancing" }],
    quick: [
      { href: "/problems", icon: Library, label: "Practice problems" }, { href: "/assess", icon: ClipboardCheck, label: "Take an assessment" },
      { href: "/study-room", icon: Timer, label: "Start focus session" }, { href: "/mock-interview", icon: Mic, label: "Mock interview" },
      { href: "/revision", icon: CalendarClock, label: "Revision" }, { href: "/study-room", icon: Coffee, label: "Study room" },
      { href: "/readiness", icon: Gauge, label: "Readiness" }, { href: "/roadmap", icon: BookOpen, label: "Read notes" },
    ],
    revision: empty ? { dueNow: 0, overdue: 0, topics: [] } : { dueNow: 5, overdue: 1, topics: [{ id: "heaps", title: "Heaps", count: 2 }, { id: "tries", title: "Tries", count: 2 }, { id: "caching", title: "Caching", count: 1 }] },
    partner: solo ? null : { name: "Sample partner", avatarId: "fox", accessory: null, level: 8, studying: empty ? null : { goal: "Graphs" },
      recent: empty ? [] : [{ key: "r1", text: "Solved a hard problem", when: "2 hours ago" }, { key: "r2", text: "Passed a topic test", when: "yesterday" }] },
    challenges: solo ? [] : [{ id: "c1", title: "Solve 20 problems together", progress: empty ? 0 : 13, target: 20, xpReward: 50 }],
    achievements: empty ? [] : [{ key: "a1", title: "Week warrior", icon: "flame", who: "You", when: "2 hours ago" }, { key: "a2", title: "Graph explorer", icon: "map", who: "Sample partner", when: "yesterday" }],
  };
}
