import type { LearningState } from "./types";

export interface RecTopic {
  id: string;
  track_id: string;
  title: string;
  sort_order: number;
  estimated_hours: number;
}

const DONE: LearningState[] = ["completed", "mastered"];
const IN_PROGRESS: LearningState[] = ["learning", "practicing"];

/** Track priority for interleaving recommendations (DSA first, then design). */
const TRACK_PRIORITY = ["dsa", "hld", "lld", "db", "cs", "swe", "interview", "projects"];

export function isUnlocked(topicId: string, prereqs: Record<string, string[]>, states: Record<string, LearningState>) {
  return (prereqs[topicId] ?? []).every((p) => DONE.includes(states[p] ?? "not_started"));
}

/**
 * Recommend what to study next: continue in-progress topics first, then the earliest
 * unlocked topics, favouring higher-priority tracks but keeping some variety.
 */
export function recommendTopics(
  topics: RecTopic[],
  prereqs: Record<string, string[]>,
  states: Record<string, LearningState>,
  limit = 3,
): (RecTopic & { reason: string })[] {
  const priority = (t: RecTopic) => {
    const i = TRACK_PRIORITY.indexOf(t.track_id);
    return i === -1 ? TRACK_PRIORITY.length : i;
  };
  const byOrder = [...topics].sort((a, b) => priority(a) - priority(b) || a.sort_order - b.sort_order);

  const inProgress = byOrder
    .filter((t) => IN_PROGRESS.includes(states[t.id] ?? "not_started"))
    .map((t) => ({ ...t, reason: "Continue where you left off" }));

  const unlocked = byOrder
    .filter((t) => (states[t.id] ?? "not_started") === "not_started" && isUnlocked(t.id, prereqs, states));

  // Take the first unlocked topic of each track in priority order, then fill.
  const seenTracks = new Set<string>();
  const fresh: (RecTopic & { reason: string })[] = [];
  for (const t of unlocked) {
    if (!seenTracks.has(t.track_id)) {
      seenTracks.add(t.track_id);
      const pre = prereqs[t.id] ?? [];
      fresh.push({ ...t, reason: pre.length ? "Prerequisites complete — unlocked" : "Good starting point" });
    }
  }

  const out: (RecTopic & { reason: string })[] = [];
  for (const t of [...inProgress.slice(0, 2), ...fresh]) {
    if (out.length >= limit) break;
    if (!out.some((o) => o.id === t.id)) out.push(t);
  }
  return out;
}

export interface WorkloadInput {
  dailyGoalMinutes: number;
  overdueRevisions: number;
  dueTodayRevisions: number;
}

/** Split today's study time: overdue reviews first (≈12 min each), then practice and reading. */
export function suggestWorkload({ dailyGoalMinutes, overdueRevisions, dueTodayRevisions }: WorkloadInput) {
  const minutes = Math.max(30, Math.min(dailyGoalMinutes || 90, 480));
  const reviews = overdueRevisions + dueTodayRevisions;
  const reviewMinutes = Math.min(reviews * 12, Math.round(minutes * 0.5));
  const reviewCount = Math.min(reviews, Math.floor(reviewMinutes / 12));
  const remaining = minutes - reviewCount * 12;
  const problems = Math.max(1, Math.floor((remaining * 0.65) / 25));
  const readingMinutes = Math.max(10, remaining - problems * 25);
  return { minutes, reviewCount, problems, readingMinutes };
}
