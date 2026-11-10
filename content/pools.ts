import { createHash } from "node:crypto";
import type { QuizQuestion } from "./types";

/**
 * Splits a topic's questions into three disjoint pools so a quick quiz, a topic test and a
 * mastery test never share a question:
 *   quick   — the easiest questions (a quiz draws 5)
 *   topic   — the middle band (a test draws 15)
 *   mastery — the hardest questions (a test draws 20)
 * Each pool is larger than one attempt so retakes see a different mix. Written (open) answers
 * never go to the quick quiz. The split is deterministic: difficulty first, then a stable hash
 * of the question id, so re-running the seed keeps questions in the same pool.
 */
export type Pool = "quick" | "topic" | "mastery";

export const POOL_DRAW: Record<Pool, number> = { quick: 5, topic: 15, mastery: 20 };
/** Smallest pool sizes (auto-graded questions) the seed check enforces per topic. */
export const POOL_MIN: Record<Pool, number> = { quick: 7, topic: 18, mastery: 24 };

const DIFF_RANK = { easy: 0, medium: 1, hard: 2 } as const;
const hash = (s: string) => createHash("md5").update(s).digest("hex");

export function difficultyOf(q: QuizQuestion): "easy" | "medium" | "hard" {
  return q.difficulty ?? (q.kind === "concept" || !q.kind ? "easy" : "medium");
}

/** Pool for every question of one topic, by question id (`${topicId}:q${i + 1}`). */
export function assignPools(topicId: string, quiz: QuizQuestion[]): Map<string, Pool> {
  const items = quiz.map((q, i) => ({ id: `${topicId}:q${i + 1}`, q, rank: DIFF_RANK[difficultyOf(q)], h: hash(`${topicId}:q${i + 1}`) }));
  const auto = items.filter((x) => (x.q.type ?? "single") !== "open").sort((a, b) => a.rank - b.rank || a.h.localeCompare(b.h));
  const open = items.filter((x) => x.q.type === "open").sort((a, b) => a.h.localeCompare(b.h));

  const n = auto.length;
  const quickN = Math.max(POOL_MIN.quick, Math.round(n * 0.15));
  const masteryN = Math.max(POOL_MIN.mastery, Math.round(n * 0.45));
  const pools = new Map<string, Pool>();
  auto.forEach((x, i) => pools.set(x.id, i < quickN ? "quick" : i >= n - masteryN ? "mastery" : "topic"));
  open.forEach((x, i) => pools.set(x.id, i === 0 ? "topic" : "mastery"));
  return pools;
}

/** Number of auto-graded questions in each pool (open answers excluded). */
export function poolSizes(topicId: string, quiz: QuizQuestion[]): Record<Pool, number> {
  const pools = assignPools(topicId, quiz);
  const sizes: Record<Pool, number> = { quick: 0, topic: 0, mastery: 0 };
  quiz.forEach((q, i) => {
    if (q.type === "open") return;
    sizes[pools.get(`${topicId}:q${i + 1}`)!]++;
  });
  return sizes;
}
