import { describe, expect, it } from "vitest";
import { levelForXp, levelProgress, xpForLevel } from "./xp";
import { safeNextPath } from "./safe-redirect";
import { chunkMarkdown } from "./markdown-chunks";
import { isUnlocked, recommendTopics, suggestWorkload } from "./recommendations";
import { metricLeader, topicLeader } from "./leaders";
import { computeAreaReadiness, computeReadiness, type ReadinessInput } from "./readiness";
import { friendlyError } from "./errors";
import { localDay } from "./format";

describe("xp levels", () => {
  it("matches the SQL formula 50·n·(n−1)", () => {
    expect([1, 2, 3, 4, 5].map(xpForLevel)).toEqual([0, 100, 300, 600, 1000]);
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(99)).toBe(1);
    expect(levelForXp(100)).toBe(2);
    expect(levelForXp(599)).toBe(3);
    expect(levelForXp(600)).toBe(4);
    expect(levelProgress(150)).toMatchObject({ level: 2, current: 50, needed: 200, pct: 25 });
  });
});

describe("safeNextPath", () => {
  it("allows relative app paths only", () => {
    expect(safeNextPath("/topics/arrays")).toBe("/topics/arrays");
    expect(safeNextPath("/join/abc?x=1")).toBe("/join/abc?x=1");
    for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "javascript:alert(1)", "%2F%2Fevil.com", "/auth/callback", "/login", null, ""]) {
      expect(safeNextPath(bad as string | null)).toBe("/dashboard");
    }
  });
});

describe("chunkMarkdown", () => {
  it("groups consecutive code fences into tab groups and keeps prose", () => {
    const md = "## Title\n\nText\n\n```python\nprint(1)\n```\n\n```cpp\ncout << 1;\n```\n\nMore text\n\n```sql\nselect 1;\n```";
    const chunks = chunkMarkdown(md);
    expect(chunks.map((c) => c.type)).toEqual(["md", "code", "md", "code"]);
    expect(chunks[1]).toEqual({ type: "code", blocks: [{ lang: "python", code: "print(1)" }, { lang: "cpp", code: "cout << 1;" }] });
    expect(chunks[3]).toEqual({ type: "code", blocks: [{ lang: "sql", code: "select 1;" }] });
  });
  it("normalises language aliases and blank fences", () => {
    const chunks = chunkMarkdown("```py\nx\n```\n```\nplain\n```");
    expect(chunks).toEqual([{ type: "code", blocks: [{ lang: "python", code: "x" }, { lang: "text", code: "plain" }] }]);
  });
});

describe("recommendations", () => {
  const topics = [
    { id: "a", track_id: "dsa", title: "A", sort_order: 1, estimated_hours: 1 },
    { id: "b", track_id: "dsa", title: "B", sort_order: 2, estimated_hours: 1 },
    { id: "c", track_id: "hld", title: "C", sort_order: 1, estimated_hours: 1 },
  ];
  const prereqs = { b: ["a"] };
  it("respects prerequisites", () => {
    expect(isUnlocked("b", prereqs, {})).toBe(false);
    expect(isUnlocked("b", prereqs, { a: "completed" })).toBe(true);
    expect(isUnlocked("b", prereqs, { a: "practicing" })).toBe(false);
  });
  it("continues in-progress topics first, then unlocked ones per track", () => {
    expect(recommendTopics(topics, prereqs, {}).map((t) => t.id)).toEqual(["a", "c"]);
    expect(recommendTopics(topics, prereqs, { c: "learning", a: "completed" }).map((t) => t.id)).toEqual(["c", "b"]);
  });
  it("prioritises overdue revisions in the daily workload", () => {
    const w = suggestWorkload({ dailyGoalMinutes: 120, overdueRevisions: 3, dueTodayRevisions: 1 });
    expect(w.reviewCount).toBe(4);
    expect(w.problems).toBeGreaterThanOrEqual(1);
    expect(suggestWorkload({ dailyGoalMinutes: 60, overdueRevisions: 20, dueTodayRevisions: 0 }).reviewCount).toBe(2);
  });
});

describe("leaders", () => {
  const base = { xp: 0, state: "not_started" as const, mastery_score: 0, independent_solved: 0 };
  it("ranks topic leaders by learning before XP", () => {
    expect(topicLeader([{ ...base, user_id: "a", xp: 500, state: "practicing" }, { ...base, user_id: "b", xp: 50, state: "completed" }])).toBe("b");
    expect(topicLeader([{ ...base, user_id: "a" }, { ...base, user_id: "b" }])).toBeNull();
    expect(topicLeader([{ ...base, user_id: "a", xp: 10, state: "learning" }, { ...base, user_id: "b", xp: 10, state: "learning" }])).toBeNull();
  });
  it("finds metric leaders and reports ties as null", () => {
    expect(metricLeader([{ user_id: "a", v: 3 }, { user_id: "b", v: 5 }], (r) => r.v)).toBe("b");
    expect(metricLeader([{ user_id: "a", v: 5 }, { user_id: "b", v: 5 }], (r) => r.v)).toBeNull();
    expect(metricLeader([{ user_id: "a", v: 0 }], (r) => r.v)).toBeNull();
  });
});

describe("readiness", () => {
  const input: ReadinessInput = {
    tracks: [{ id: "dsa", title: "DSA" }, { id: "db", title: "Databases" }],
    topics: [{ id: "t1", track_id: "dsa" }, { id: "t2", track_id: "dsa" }, { id: "d1", track_id: "db" }],
    progress: [{ topic_id: "t1", state: "mastered", mastery_score: 90, quiz_best_pct: 100 }],
    coreByTopic: { t1: 4, t2: 4 },
    independentCoreByTopic: { t1: 4, t2: 0 },
    revisions: [{ track_id: "dsa", outcome: "success" }, { track_id: "dsa", outcome: "success" }, { track_id: "dsa", outcome: "fail" }],
    mocks: [{ kind: "dsa", score_pct: 50, partner_score_pct: 70, ended_at: "2026-11-01" }],
  };
  it("scores only available evidence and explains each component", () => {
    const dsa = computeAreaReadiness(input, "dsa");
    const byKey = Object.fromEntries(dsa.components.map((c) => [c.key, c.score]));
    expect(byKey).toEqual({ completion: 50, mastery: 45, assessment: 100, independence: 50, retention: 67, mocks: 70 });
    expect(dsa.confidence).toBe("high");
    const db = computeAreaReadiness(input, "db");
    expect(db.components.find((c) => c.key === "mocks")).toBeUndefined();
    expect(db.components.find((c) => c.key === "retention")?.score).toBeNull();
    expect(db.confidence).toBe("medium");
  });
  it("produces an overall score between 0 and 100 without predictions", () => {
    const r = computeReadiness(input);
    expect(r.overall).toBeGreaterThan(0);
    expect(r.overall).toBeLessThanOrEqual(100);
    expect(r.weaknesses[0].trackId).toBe("db");
  });
});

describe("helpers", () => {
  it("maps RPC error codes to friendly text", () => {
    expect(friendlyError({ message: "invitation_expired" })).toMatch(/expired/);
    expect(friendlyError(new Error("weird"))).toMatch(/Something went wrong/);
  });
  it("computes local calendar days in a time zone", () => {
    expect(localDay("2026-11-01T20:00:00Z", "Asia/Kolkata")).toBe("2026-11-02");
    expect(localDay("2026-11-01T20:00:00Z", "America/Los_Angeles")).toBe("2026-11-01");
  });
});
