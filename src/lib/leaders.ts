import type { LearningState } from "./types";

const STATE_RANK: Record<LearningState, number> = {
  not_started: 0, learning: 1, practicing: 2, completed: 3, mastered: 4,
};

export interface StandingLike {
  user_id: string;
  xp: number;
  state: LearningState;
  mastery_score: number;
  independent_solved: number;
}

/**
 * Topic leader is decided by demonstrated learning first (state, then mastery score,
 * then independent solves) and only then by XP. Returns null for ties or no activity.
 */
export function topicLeader(rows: StandingLike[]): string | null {
  if (rows.length < 2) return rows.length === 1 && hasActivity(rows[0]) ? rows[0].user_id : null;
  const sorted = [...rows].sort(compareStanding);
  if (!hasActivity(sorted[0])) return null;
  return compareStanding(sorted[0], sorted[1]) === 0 ? null : sorted[0].user_id;
}

function hasActivity(r: StandingLike) {
  return r.xp > 0 || r.state !== "not_started";
}

export function compareStanding(a: StandingLike, b: StandingLike): number {
  return (
    STATE_RANK[b.state] - STATE_RANK[a.state] ||
    b.mastery_score - a.mastery_score ||
    b.independent_solved - a.independent_solved ||
    b.xp - a.xp
  );
}

/** Leader by a numeric metric (weekly XP, lifetime XP). Null on ties or when everyone is at zero. */
export function metricLeader<T extends { user_id: string }>(rows: T[], metric: (r: T) => number): string | null {
  if (!rows.length) return null;
  const sorted = [...rows].sort((a, b) => metric(b) - metric(a));
  const top = metric(sorted[0]);
  if (top <= 0) return null;
  if (sorted[1] && metric(sorted[1]) === top) return null;
  return sorted[0].user_id;
}
