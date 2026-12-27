// The 12-week plan and Striver's A2Z sheet, combined with one person's progress. Pure functions,
// run on the server: the content they read is too big to ship to the browser.
import { planWeeks, type PlanWeekDef } from "../../content/roadmap-plan";
import { sheetLessonId, sheetProblemId, sheetRowUrl, sheetSections, type Counts, type SheetLevel, type SheetSectionDef } from "../../content/striver-sheet";

export interface RoadmapProgress { solved: ReadonlySet<string>; ticks: ReadonlySet<string> }
export const NO_PROGRESS: RoadmapProgress = { solved: new Set(), ticks: new Set() };

export const LEVELS = ["easy", "medium", "hard"] as const;
const LEVEL_INDEX: Record<Exclude<SheetLevel, "L">, number> = { E: 0, M: 1, H: 2 };
const sum = (c: readonly number[]) => c.reduce((a, b) => a + b, 0);

// ---------------------------------------------------------------------------
// Sheet
// ---------------------------------------------------------------------------
export interface SheetRowView {
  key: string;
  title: string;
  level: "easy" | "medium" | "hard" | "lesson";
  url: string;
  /** Library problem to log, or null for lessons (ticked via `lessonId`). */
  problemId: string | null;
  lessonId: string | null;
  done: boolean;
}
export interface SheetGroupView { name: string; rows: SheetRowView[]; done: number }
export interface SheetSectionView {
  id: string; name: string; when: string;
  need: Counts | null;
  /** Different problems solved at each level (not capped at what's needed). */
  solved: Counts;
  /** Solves that count towards the section, and how many it needs. */
  got: number; required: number;
  complete: boolean;
  /** Different problems to choose from. */
  problems: number;
  groups: SheetGroupView[];
}
export interface SheetView {
  sections: SheetSectionView[];
  got: number; required: number;
  /** Per level: what counts so far, and what's needed. */
  gotByLevel: Counts; needByLevel: Counts;
  complete: number; completable: number;
  /** Different sheet problems solved in all, needed or bonus. */
  solved: number;
}

function sectionView(def: SheetSectionDef, progress: RoadmapProgress): SheetSectionView {
  // Several rows can lead to one LeetCode problem, so count problems rather than rows.
  const all = new Set<string>();
  const solved: [Set<string>, Set<string>, Set<string>] = [new Set(), new Set(), new Set()];
  const groups = def.groups.map((g, gi) => {
    const rows = g.rows.map((row, i): SheetRowView => {
      const [slug, title, level] = row;
      const problemId = sheetProblemId(row);
      const lessonId = problemId ? null : sheetLessonId(slug);
      const done = problemId ? progress.solved.has(problemId) : progress.ticks.has(lessonId!);
      if (problemId && level !== "L") {
        all.add(problemId);
        if (done) solved[LEVEL_INDEX[level]].add(problemId);
      }
      return { key: `${def.id}-${gi}-${i}`, title, level: level === "L" ? "lesson" : LEVELS[LEVEL_INDEX[level]], url: sheetRowUrl(row), problemId, lessonId, done };
    });
    return { name: g.name, rows, done: rows.filter((r) => r.done).length };
  });
  const counts = solved.map((s) => s.size) as Counts;
  const required = def.need ? sum(def.need) : 0;
  // Extra solves at one level never make up for another level.
  const got = def.need ? sum(def.need.map((n, i) => Math.min(n, counts[i]))) : 0;
  return { id: def.id, name: def.name, when: def.when, need: def.need, solved: counts, got, required, complete: !!def.need && got >= required, problems: all.size, groups };
}

export function buildSheet(progress: RoadmapProgress): SheetView {
  const sections = sheetSections.map((s) => sectionView(s, progress));
  const level = (pick: (s: SheetSectionView, i: number) => number) =>
    [0, 1, 2].map((i) => sum(sections.map((s) => pick(s, i)))) as Counts;
  const required = sections.filter((s) => s.need);
  const solved = new Set(sections.flatMap((s) => s.groups.flatMap((g) => g.rows.filter((r) => r.done && r.problemId).map((r) => r.problemId!))));
  return {
    sections,
    got: sum(sections.map((s) => s.got)), required: sum(sections.map((s) => s.required)),
    gotByLevel: level((s, i) => Math.min(s.need?.[i] ?? 0, s.solved[i])), needByLevel: level((s, i) => s.need?.[i] ?? 0),
    complete: required.filter((s) => s.complete).length, completable: required.length,
    solved: solved.size,
  };
}

/** "3 easy, 6 medium and 1 hard" */
export function needText(need: Counts): string {
  const parts = need.map((n, i) => (n ? `${n} ${LEVELS[i]}` : "")).filter(Boolean);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0] ?? "";
}

// ---------------------------------------------------------------------------
// Plan
// ---------------------------------------------------------------------------
export interface PlanTaskView {
  id: string; text: string; link?: { label: string; href: string };
  done: boolean;
  /** Problem tasks only: they fill in from solves and can't be ticked. */
  problems: { got: number; required: number; needs: string } | null;
}
export interface PlanWeekView { number: number; title: string; focus: string; tasks: PlanTaskView[] }

export function buildPlan(progress: RoadmapProgress, sheet: SheetView, weeks: PlanWeekDef[] = planWeeks): PlanWeekView[] {
  const byId = new Map(sheet.sections.map((s) => [s.id, s]));
  return weeks.map((w, i) => ({
    number: i + 1, title: w.title, focus: w.focus,
    tasks: w.tasks.map((t): PlanTaskView => {
      const base = { id: t.id, text: t.text, link: t.link };
      if (!t.sections) return { ...base, done: progress.ticks.has(t.id), problems: null };
      const need: Counts = [0, 0, 0];
      let got = 0;
      for (const id of t.sections) {
        const s = byId.get(id)!;
        const share = t.need ?? s.need ?? [0, 0, 0];
        share.forEach((n, l) => {
          need[l] += n;
          got += Math.min(n, Math.max(0, s.solved[l] - (t.after?.[l] ?? 0)));
        });
      }
      const required = sum(need);
      return { ...base, done: got >= required, problems: { got, required, needs: needText(need) } };
    }),
  }));
}

export const planTotals = (weeks: PlanWeekView[]) => {
  const tasks = weeks.flatMap((w) => w.tasks);
  return { done: tasks.filter((t) => t.done).length, total: tasks.length };
};

/** Sheet sections in the order the plan reaches them, starting from `week`; bonus sections last. */
export function sectionOrder(week: number | null, weeks: PlanWeekDef[] = planWeeks): string[] {
  const planned = weeks.map((w) => w.tasks.flatMap((t) => t.sections ?? []));
  const from = (week ?? 1) - 1;
  return [...new Set([...planned.slice(from).flat(), ...planned.slice(0, from).flat(), ...sheetSections.map((s) => s.id)])];
}

/** The section to open first: the first unfinished one in plan order. */
export const startingSection = (sheet: SheetView, order: string[]) =>
  order.find((id) => sheet.sections.some((s) => s.id === id && s.need && !s.complete)) ?? order[0];
