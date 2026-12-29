import { beforeAll, describe, expect, it } from "vitest";
import { planWeeks } from "../../content/roadmap-plan";
import { sheetLessonId, sheetProblemId, sheetSections } from "../../content/striver-sheet";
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

  it("has every step of the roadmap, ready to log or tick", async () => {
    const problems = new Set((await t.admin<{ id: string }>(`select id from problems`)).map((p) => p.id));
    const items = new Set((await t.admin<{ id: string }>(`select id from roadmap_items`)).map((i) => i.id));
    for (const row of sheetSections.flatMap((s) => s.groups.flatMap((g) => g.rows))) {
      const id = sheetProblemId(row);
      expect(id ? problems.has(id) : items.has(sheetLessonId(row[0])), row[1]).toBe(true);
    }
    for (const task of planWeeks.flatMap((w) => w.tasks)) expect(items.has(task.id), task.id).toBe(!task.sections);
  });

  it("preserves previous attempts while retiring the paid catalog on reseed", async () => {
    const { readFileSync } = await import("node:fs");
    const path = await import("node:path");
    const oldId = "dsamaster-merge-intervals";
    await t.admin(`insert into problems (id, title, platform, url, difficulty, pattern, estimated_minutes)
      values ($1, 'Merge Intervals', 'dsamaster', 'https://example.com/old', 'medium', 'intervals', 25)`, [oldId]);
    await t.admin("insert into problem_topics(problem_id, topic_id, is_core) values ($1, 'intervals', true)", [oldId]);
    await t.admin("insert into problem_attempts(user_id, problem_id, result) values ($1, $2, 'solved')", [USERS.ana, oldId]);
    await t.db.exec(readFileSync(path.resolve(__dirname, "../../supabase/seed.sql"), "utf8"));
    expect(await t.admin(`select p.url, p.is_premium, pt.is_core from problems p
      join problem_topics pt on pt.problem_id = p.id join problem_attempts a on a.problem_id = p.id
      where p.id = $1`, [oldId])).toEqual([{ url: "https://leetcode.com/problems/merge-intervals/", is_premium: true, is_core: false }]);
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
      `select k.correct_index from quiz_questions q join quiz_answer_keys k on k.question_id = q.id where q.topic_id = 'two-pointers' and q.qtype = 'single' order by q.sort_order, q.id`);
    const quiz = await t.rpc<{ scorePct: number; passed: boolean }>(USERS.ana, "submit_quiz", {
      p_topic: "two-pointers", p_answers: keys.map((k) => k.correct_index) });
    expect(quiz).toMatchObject({ scorePct: 100, passed: true });
    const attempt = await t.rpc<{ xpAwarded: number }>(USERS.ana, "log_attempt", { p_problem: "3sum", p_result: "solved" });
    expect(attempt.xpAwarded).toBe(20);
    const mock = await t.rpc<string>(USERS.ana, "start_mock", { p_kind: "system_design" });
    expect(mock).toMatch(/[0-9a-f-]{36}/);
  });

  it("scores every question in the real bank as correct when answered with its key", async () => {
    // Each topic's full pool, answered from the stored key, must grade 100%: proves the generator's
    // shuffles, answer keys and server-side grading agree for every format.
    const rows = await t.admin<{ id: string; qtype: string; answer: Record<string, unknown> }>(
      `select q.id, q.qtype, k.answer from quiz_questions q join quiz_answer_keys k on k.question_id = q.id where q.qtype <> 'open'`);
    const toAnswer = (r: { qtype: string; answer: Record<string, unknown> }) =>
      r.qtype === "single" ? r.answer.index : r.qtype === "multi" ? r.answer.indices : r.qtype === "numeric" ? r.answer.value
        : r.qtype === "text" ? (r.answer.accept as string[])[0] : r.answer.order;
    const wrong = await t.admin<{ id: string }>(
      `select x.id from jsonb_to_recordset($1::jsonb) as x(id text, qtype text, v jsonb)
       join quiz_answer_keys k on k.question_id = x.id
       where not private.grade_answer(x.qtype, x.v, k.answer)`,
      [JSON.stringify(rows.map((r) => ({ id: r.id, qtype: r.qtype, v: toAnswer(r) })))]);
    expect(wrong.map((w) => w.id)).toEqual([]);

    const a = await t.rpc<{ id: string; questions: { id: string; type: string }[] }>(USERS.ana, "start_assessment", { p_mode: "topic", p_topic: "two-pointers", p_seed: 11 });
    expect(a.questions.length).toBeGreaterThanOrEqual(10);
    const byId = new Map(rows.map((r) => [r.id, r]));
    for (const q of a.questions) {
      const r = byId.get(q.id);
      await t.rpc(USERS.ana, "save_answer", { p_id: a.id, p_question: q.id, p_answer: JSON.stringify(r ? toAnswer(r) : "my approach") });
    }
    const done = await t.rpc<{ scorePct: number; result: { passed: boolean } }>(USERS.ana, "submit_assessment", { p_id: a.id });
    expect(done.scorePct).toBe(100);
    expect(done.result.passed).toBe(true);
  });
});
