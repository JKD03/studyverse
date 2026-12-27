import { describe, expect, it } from "vitest";
import { planWeeks } from "../../content/roadmap-plan";
import { sheetProblemId, sheetSections } from "../../content/striver-sheet";
import { addDays, isPlanDate, planEnd, planPosition, weekDates } from "./plan-dates";
import { NO_PROGRESS, buildPlan, buildSheet, needText, planTotals, sectionOrder, startingSection, type RoadmapProgress } from "./roadmap";

/** Distinct problem ids of a section at one level. */
const pool = (section: string, level: "E" | "M" | "H") =>
  [...new Set(sheetSections.find((s) => s.id === section)!.groups.flatMap((g) => g.rows).filter((r) => r[2] === level).map((r) => sheetProblemId(r)!))];
const solved = (...ids: string[][]): RoadmapProgress => ({ solved: new Set(ids.flat()), ticks: new Set() });
const section = (p: RoadmapProgress, id: string) => buildSheet(p).sections.find((s) => s.id === id)!;
const task = (p: RoadmapProgress, id: string) => buildPlan(p, buildSheet(p)).flatMap((w) => w.tasks).find((t) => t.id === id)!;

describe("sheet sections", () => {
  it("starts empty with 140 needed problems over 18 sections", () => {
    const s = buildSheet(NO_PROGRESS);
    expect(s).toMatchObject({ got: 0, required: 140, complete: 0, completable: 18, solved: 0 });
    expect(s.sections.reduce((n, x) => n + x.groups.reduce((m, g) => m + g.rows.length, 0), 0)).toBe(495);
  });

  it("completes only when every level's number is met", () => {
    // Linked List needs 3 easy, 6 medium, 1 hard.
    const nearly = solved(pool("linked-list", "E").slice(0, 3), pool("linked-list", "M").slice(0, 6));
    expect(section(nearly, "linked-list")).toMatchObject({ got: 9, required: 10, complete: false });
    const done = solved([...nearly.solved], pool("linked-list", "H").slice(0, 1));
    expect(section(done, "linked-list")).toMatchObject({ got: 10, complete: true });
  });

  it("never lets extra solves at one level stand in for another", () => {
    const s = section(solved(pool("linked-list", "M")), "linked-list");
    expect(s.solved[1]).toBeGreaterThan(10);
    expect(s).toMatchObject({ got: 6, complete: false });
  });

  it("counts a problem once even when several rows lead to it", () => {
    const rows = sheetSections.find((s) => s.id === "binary-search")!.groups.flatMap((g) => g.rows).filter((r) => r[3] === "split-array-largest-sum");
    expect(rows.length).toBeGreaterThan(1);
    expect(section(solved(["split-array-largest-sum"]), "binary-search").solved).toEqual([0, 0, 1]);
  });

  it("ticks lessons by hand without counting them as problems", () => {
    const s = buildSheet({ solved: new Set(), ticks: new Set(["lesson-basic-hashing"]) });
    // Listed under both Beginner Warm-up and Hashing: one lesson, ticked in both places.
    expect(s.sections.flatMap((x) => x.groups.flatMap((g) => g.rows)).filter((r) => r.done)).toHaveLength(2);
    expect(s).toMatchObject({ got: 0, solved: 0 });
  });

  it("treats bonus sections as never needed", () => {
    expect(section(solved(pool("beginner", "E")), "beginner")).toMatchObject({ need: null, got: 0, required: 0, complete: false });
  });

  it("describes what's needed", () => {
    expect(needText([3, 6, 1])).toBe("3 easy, 6 medium and 1 hard");
    expect(needText([0, 5, 0])).toBe("5 medium");
  });
});

describe("plan tasks", () => {
  it("fills problem tasks from solves and other tasks from ticks", () => {
    const p: RoadmapProgress = { solved: new Set([...pool("hashing", "M").slice(0, 3), ...pool("hashing", "H").slice(0, 1)]), ticks: new Set(["w1-resume"]) };
    expect(task(p, "w1-arrays")).toMatchObject({ done: false, problems: { got: 4, required: 15, needs: "4 easy, 9 medium and 2 hard" } });
    expect(task(p, "w1-resume")).toMatchObject({ done: true, problems: null });
  });

  it("splits a shared section: the first task fills before the second", () => {
    const eleven = solved(pool("graphs", "M").slice(0, 11));
    expect(task(eleven, "w4-graphs-traversal").problems!.got).toBe(9);
    expect(task(eleven, "w4-graphs-paths").problems!.got).toBe(2);
    const all = solved(pool("graphs", "E"), pool("graphs", "M"), pool("graphs", "H"));
    expect([task(all, "w4-graphs-traversal").done, task(all, "w4-graphs-paths").done]).toEqual([true, true]);
  });

  it("is finished exactly when the sheet's numbers are met and everything else is ticked", () => {
    const everything: RoadmapProgress = {
      solved: new Set(sheetSections.flatMap((s) => (["E", "M", "H"] as const).flatMap((l, i) => pool(s.id, l).slice(0, s.need?.[i] ?? 0)))),
      ticks: new Set(planWeeks.flatMap((w) => w.tasks).map((t) => t.id)),
    };
    const sheet = buildSheet(everything);
    expect(sheet).toMatchObject({ got: 140, complete: 18 });
    expect(planTotals(buildPlan(everything, sheet))).toEqual({ done: 57, total: 57 });
  });

  it("orders sections from the current week and opens the first unfinished one", () => {
    const order = sectionOrder(3);
    expect(order.slice(0, 2)).toEqual(["linked-list", "heaps"]);
    expect(new Set(order).size).toBe(sheetSections.length);
    const done = solved(pool("linked-list", "E"), pool("linked-list", "M"), pool("linked-list", "H"));
    expect(startingSection(buildSheet(done), order)).toBe("heaps");
  });
});

describe("plan dates", () => {
  it("places you in the twelve weeks", () => {
    expect(planPosition(null, "2026-12-24")).toEqual({ week: null, status: "unset" });
    expect(planPosition("2026-12-07", "2026-12-06")).toEqual({ week: 1, status: "upcoming" });
    expect(planPosition("2026-12-07", "2026-12-07")).toEqual({ week: 1, status: "active" });
    expect(planPosition("2026-12-07", "2026-12-14")).toEqual({ week: 2, status: "active" });
    expect(planPosition("2026-12-07", planEnd("2026-12-07"))).toEqual({ week: 12, status: "active" });
    expect(planPosition("2026-12-07", "2027-03-01")).toEqual({ week: 12, status: "finished" });
  });

  it("crosses month and year ends", () => {
    expect(planEnd("2026-12-07")).toBe("2027-02-28");
    expect(addDays("2027-02-28", 1)).toBe("2027-03-01");
    expect(weekDates("2026-12-07", 4)).toBe("28 Dec – 3 Jan");
  });

  it("accepts only real, plausible dates", () => {
    expect(["2026-12-07", "2028-02-29"].every(isPlanDate)).toBe(true);
    expect(["0002-12-07", "2026-02-30", "2026-13-01", "", null, undefined, "tomorrow"].some(isPlanDate)).toBe(false);
  });
});
