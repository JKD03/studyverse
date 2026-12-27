// SAMPLE roadmap progress for the /e2e/roadmap and /e2e/a2z fixtures: made up, never a real account.
import { sheetProblemId, sheetSections } from "../../../content/striver-sheet";
import { addDays, planPosition } from "@/lib/plan-dates";
import type { RoadmapProgress } from "@/lib/roadmap";
import { weekOf } from "@/lib/study-time";
import type { StudyWeek } from "@/components/roadmap/types";

/** Solves up to `counts` problems per level in each section. */
function solve(bySection: Record<string, [number, number, number]>): Set<string> {
  const out = new Set<string>();
  for (const s of sheetSections) {
    const left = [...(bySection[s.id] ?? [0, 0, 0])];
    for (const row of s.groups.flatMap((g) => g.rows)) {
      const id = sheetProblemId(row);
      const l = "EMH".indexOf(row[2]);
      if (id && !out.has(id) && left[l] > 0) { left[l]--; out.add(id); }
    }
  }
  return out;
}

export const samplePeople = {
  me: { name: "Sample learner", avatarId: "hamster", accessory: null },
  partner: { name: "Sample partner", avatarId: "fox", accessory: null },
};
export const sampleProgress: { me: RoadmapProgress; partner: RoadmapProgress } = {
  me: {
    solved: solve({ arrays: [6, 7, 1], hashing: [0, 3, 1], "binary-search": [2, 6, 1], "sliding-window": [0, 7, 2], "stacks-queues": [3, 4, 1], "linked-list": [2, 4, 0] }),
    ticks: new Set(["w1-resume", "w1-linkedin", "w1-language", "w1-mistake-log", "w2-system-map", "w2-referral-list", "w3-runtime"]),
  },
  partner: { solved: solve({ arrays: [5, 6, 1], hashing: [0, 3, 1], "binary-search": [2, 5, 0], "stacks-queues": [2, 3, 1] }), ticks: new Set() },
};
/** Two weeks and a few days in, with the partner a week behind. */
export function samplePlan(today: string) {
  const start = addDays(today, -17);
  return { start, me: planPosition(start, today), partner: planPosition(addDays(today, -10), today) };
}
export function sampleStudy(today: string): StudyWeek {
  const { days, todayIndex } = weekOf(today);
  const upTo = (m: number[], now: number) => m.map((v, i) => (i < todayIndex ? v : i === todayIndex ? now : 0));
  return {
    days, todayIndex, running: null, shared: true, minutes: upTo([95, 120, 70, 105, 90, 190, 0], 40),
    partner: { private: false, running: null, minutes: upTo([80, 95, 110, 100, 60, 150, 0], 55) },
  };
}
