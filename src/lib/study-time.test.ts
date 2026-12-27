import { describe, expect, it } from "vitest";
import { hoursMinutes, minutesByDay, runningSeconds, weekOf } from "./study-time";

describe("study time", () => {
  it("runs weeks from Monday to Sunday", () => {
    expect(weekOf("2026-12-24")).toEqual({ todayIndex: 3, days: ["2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27"] });
    expect(weekOf("2026-12-27").todayIndex).toBe(6);
    expect(weekOf("2026-12-28")).toMatchObject({ todayIndex: 0, days: expect.arrayContaining(["2027-01-03"]) });
  });

  it("adds sessions and manual minutes on the person's own calendar day", () => {
    const { days } = weekOf("2026-12-24");
    const sessions = [
      { user_id: "a", ended_at: "2026-12-23T20:00:00Z", duration_minutes: 50 }, // already Thursday in India
      { user_id: "b", ended_at: "2026-12-23T20:00:00Z", duration_minutes: 30 },
      { user_id: "a", ended_at: "2026-12-20T10:00:00Z", duration_minutes: 99 }, // last week
    ];
    const entries = [{ user_id: "a", day: "2026-12-24", minutes: 15 }, { user_id: "a", day: "2026-12-22", minutes: 45 }];
    expect(minutesByDay("a", "Asia/Kolkata", days, sessions, entries)).toEqual([0, 45, 0, 65, 0, 0, 0]);
    expect(minutesByDay("b", "UTC", days, sessions, entries)).toEqual([0, 0, 30, 0, 0, 0, 0]);
  });

  it("never shows less than zero", () => {
    expect(minutesByDay("a", "UTC", ["2026-12-24"], [], [{ user_id: "a", day: "2026-12-24", minutes: -20 }])).toEqual([0]);
  });

  it("counts a running timer up to where the server stops", () => {
    const s = { startedAt: "2026-12-24T10:00:00Z", plannedMinutes: 180 };
    expect(runningSeconds(s, Date.parse("2026-12-24T10:01:05Z"))).toBe(65);
    expect(runningSeconds(s, Date.parse("2026-12-24T20:00:00Z"))).toBe(195 * 60);
    expect(runningSeconds(s, Date.parse("2026-12-24T09:59:00Z"))).toBe(0);
    expect(runningSeconds(null, 1)).toBe(0);
    expect(runningSeconds(s, 0)).toBe(0);
  });

  it("formats hours and minutes", () => {
    expect([0, 59, 3900, 36000].map(hoursMinutes)).toEqual(["0h 00m", "0h 00m", "1h 05m", "10h 00m"]);
  });
});
