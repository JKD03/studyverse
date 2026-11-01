import { beforeAll, describe, expect, it } from "vitest";
import { createTestDb, USERS, type TestDb } from "./harness";

describe("generated seed", () => {
  let t: TestDb;
  beforeAll(async () => {
    t = await createTestDb({ seed: "full" });
    await t.createUser(USERS.ana, "Ana");
  });

  it("loads all eight tracks with ordered topics, problems and resources", async () => {
    const [counts] = await t.admin<Record<string, string>>(`
      select (select count(*) from tracks) tracks, (select count(*) from topics) topics,
             (select count(*) from problems) problems, (select count(*) from learning_resources) resources,
             (select count(*) from quiz_questions) questions, (select count(*) from avatars) avatars,
             (select count(*) from learning_resources where verification_status <> 'verified') unverified`);
    expect(Number(counts.tracks)).toBe(8);
    expect(Number(counts.topics)).toBeGreaterThan(100);
    expect(Number(counts.problems)).toBeGreaterThan(300);
    expect(Number(counts.avatars)).toBe(10);
    expect(Number(counts.unverified)).toBe(0);
    const missingKeys = await t.admin(`select q.id from quiz_questions q left join quiz_answer_keys k on k.question_id = q.id where k.question_id is null`);
    expect(missingKeys).toHaveLength(0);
  });

  it("is idempotent when re-applied", async () => {
    const { readFileSync } = await import("node:fs");
    const path = await import("node:path");
    await t.db.exec(readFileSync(path.resolve(__dirname, "../../supabase/seed.sql"), "utf8"));
    const [c] = await t.admin<{ c: string }>(`select count(*) c from topics`);
    expect(Number(c.c)).toBeGreaterThan(100);
  });

  it("supports the learning flow on real content", async () => {
    const keys = await t.admin<{ correct_index: number }>(
      `select k.correct_index from quiz_questions q join quiz_answer_keys k on k.question_id = q.id where q.topic_id = 'two-pointers' order by q.sort_order, q.id`);
    const quiz = await t.rpc<{ scorePct: number; passed: boolean }>(USERS.ana, "submit_quiz", {
      p_topic: "two-pointers", p_answers: keys.map((k) => k.correct_index) });
    expect(quiz).toMatchObject({ scorePct: 100, passed: true });
    const attempt = await t.rpc<{ xpAwarded: number }>(USERS.ana, "log_attempt", { p_problem: "3sum", p_result: "solved" });
    expect(attempt.xpAwarded).toBe(20);
    const mock = await t.rpc<string>(USERS.ana, "start_mock", { p_kind: "system_design" });
    expect(mock).toMatch(/[0-9a-f-]{36}/);
  });
});
