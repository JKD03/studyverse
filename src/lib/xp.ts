// Level n is reached at 50·n·(n−1) XP: 0, 100, 300, 600, 1000, … Mirrors private.level_for_xp().

export function xpForLevel(level: number): number {
  return 50 * level * (level - 1);
}

export function levelForXp(xp: number): number {
  return Math.max(1, Math.floor((1 + Math.sqrt(1 + 0.08 * Math.max(0, xp))) / 2));
}

export function levelProgress(xp: number) {
  const level = levelForXp(xp);
  const floor = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, current: xp - floor, needed: next - floor, pct: Math.round(((xp - floor) / (next - floor)) * 100) };
}

/** Human-readable descriptions of each XP rule for the transparency page. */
export const XP_EXPLANATIONS: { type: string; label: string }[] = [
  { type: "solve_easy / solve_medium / solve_hard", label: "First independent solve (no hints, no solution viewed)" },
  { type: "assisted_*", label: "First solve with hints or after reading a solution — smaller reward" },
  { type: "revision_success", label: "On-time spaced-repetition review solved independently" },
  { type: "quiz_pass / quiz_perfect", label: "Passing / acing a topic assessment, once per topic" },
  { type: "topic_complete / topic_mastered", label: "Meeting a topic's completion or mastery criteria" },
  { type: "duo_topic", label: "Both partners completing the same topic" },
  { type: "session_complete", label: "Completed focus session of 20+ server-timed minutes (max 4/day)" },
  { type: "mock_complete / mock_review", label: "Completing a mock interview, or reviewing your partner's" },
  { type: "challenge / achievement", label: "Weekly challenge and achievement rewards" },
];
