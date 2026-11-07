import { describe, expect, it } from "vitest";
import {
  activityDays, competitionPoints, currentWeek, dailySeries, firstSolves, previousWeek, rankBy, solveRate, solvedIn, testAccuracy,
  type AttemptRow, type XpRow,
} from "./competition";

const now = new Date("2026-11-05T12:00:00Z"); // a Thursday
const week = currentWeek(now);
const xp = (user_id: string, event_type: string, points: number, created_at: string): XpRow => ({ user_id, event_type, points, created_at });
const at = (user_id: string, problem_id: string, result: string, attempted_at: string): AttemptRow => ({ user_id, problem_id, result, attempted_at });

describe("competition", () => {
  it("uses the existing Monday 00:00 UTC week", () => {
    expect(week.from.toISOString()).toBe("2026-11-02T00:00:00.000Z");
    expect(week.to.toISOString()).toBe("2026-11-09T00:00:00.000Z");
    expect(previousWeek(now).from.toISOString()).toBe("2026-10-26T00:00:00.000Z");
  });

  it("counts only problem, assessment and mock XP, inside the period", () => {
    const rows = [
      xp("a", "solve_hard", 40, "2026-11-03T10:00:00Z"),
      xp("a", "quiz_pass", 25, "2026-11-04T10:00:00Z"),
      xp("a", "session_complete", 30, "2026-11-04T11:00:00Z"), // focus time: not competitive
      xp("a", "notes_read", 5, "2026-11-04T12:00:00Z"), // reading: not competitive
      xp("a", "solve_easy", 10, "2026-11-01T23:59:59Z"), // last week
      xp("b", "solve_medium", 20, "2026-11-03T10:00:00Z"),
    ];
    expect(competitionPoints(rows, "a", week)).toBe(65);
    expect(competitionPoints(rows, "a", { from: null, to: week.to })).toBe(75);
    expect(competitionPoints(rows, "b", week)).toBe(20);
  });

  it("counts each problem once, at its first solve, by difficulty", () => {
    const attempts = [
      at("a", "p1", "failed", "2026-10-30T10:00:00Z"),
      at("a", "p1", "solved_with_hints", "2026-11-03T10:00:00Z"),
      at("a", "p1", "solved", "2026-11-04T10:00:00Z"), // re-solve: no second count
      at("a", "p2", "solved", "2026-10-28T10:00:00Z"), // solved last week
      at("a", "p3", "partial", "2026-11-04T10:00:00Z"),
    ];
    const first = firstSolves(attempts);
    const diff = (id: string) => ({ p1: "hard", p2: "easy", p3: "medium" } as const)[id as "p1"];
    expect(solvedIn(first, "a", week, diff)).toEqual({ easy: 0, medium: 0, hard: 1, total: 1 });
    expect(solvedIn(first, "a", { from: null, to: week.to }, diff).total).toBe(2);
    expect(solveRate(attempts, "a", week)).toEqual({ solved: 2, attempts: 3, pct: 67 });
  });

  it("gives tied players the same rank", () => {
    const r = rankBy([{ id: "a", points: 50 }, { id: "b", points: 50 }]);
    expect([r.get("a"), r.get("b")]).toEqual([1, 1]);
    const r2 = rankBy([{ id: "a", points: 10 }, { id: "b", points: 70 }]);
    expect([r2.get("a"), r2.get("b")]).toEqual([2, 1]);
  });

  it("reports test accuracy from real answers, or nothing", () => {
    const rows = [{ user_id: "a", correct: 8, total: 10, created_at: "2026-11-03T00:00:00Z" }, { user_id: "a", correct: 3, total: 5, created_at: "2026-11-04T00:00:00Z" }];
    expect(testAccuracy(rows, "a", week)).toEqual({ correct: 11, total: 15, pct: 73 });
    expect(testAccuracy(rows, "b", week).pct).toBeNull();
  });

  it("leaves days that haven't happened yet empty instead of zero", () => {
    const rows = [xp("a", "solve_easy", 10, "2026-11-03T10:00:00Z")];
    const first = firstSolves([at("a", "p1", "solved", "2026-11-03T10:00:00Z")]);
    const s = dailySeries(rows, first, "a", week.from, 7, now);
    expect(s.map((d) => d.points)).toEqual([0, 10, 0, 0, null, null, null]);
    expect(s[1].solved).toBe(1);
  });

  it("builds heatmap days from attempts, solves and points", () => {
    const attempts = [at("a", "p1", "failed", "2026-11-03T09:00:00Z"), at("a", "p1", "solved", "2026-11-03T10:00:00Z")];
    const days = activityDays([xp("a", "solve_easy", 10, "2026-11-03T10:00:00Z")], attempts, firstSolves(attempts), "a", week.from, week.to);
    expect(days).toHaveLength(7);
    expect(days[1]).toEqual({ day: "2026-11-03", attempts: 2, solved: 1, points: 10 });
  });
});
