import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb, pairUp, USERS, type TestDb } from "./harness";

const { ana, ben } = USERS;

interface Q { id: string; type: string; options: string[]; key?: { answer: unknown; explanation: string } | null; hints: string[] }
interface Attempt {
  id: string; status: string; mode: string; questions: Q[]; answers: Record<string, { v: unknown; changes: number }>;
  scorePct: number | null; correct: number | null; graded: number | null; xpAwarded: number; alreadySubmitted?: boolean;
  expiresAt: string | null; flags: string[]; result: { passed: boolean; byTopic: Record<string, { correct: number; graded: number }>; topicScored: boolean } | null;
}

// Eight extra questions in every format, so "arrays" has a 10-question pool.
const EXTRA = `
insert into public.quiz_questions (id, topic_id, prompt, options, sort_order, qtype, difficulty, hints, minutes) values
  ('arrays-m1', 'arrays', 'Which are O(1)?', '["index read","append (amortised)","insert at front"]', 3, 'multi', 'medium', '["think about shifting"]', 1.5),
  ('arrays-n1', 'arrays', 'Max subarray of [-2,1,-3,4,-1,2,1,-5,4]?', '[]', 4, 'numeric', 'medium', '[]', 2),
  ('arrays-t1', 'arrays', 'Name the algorithm for max subarray in O(n)', '[]', 5, 'text', 'hard', '[]', 1.5),
  ('arrays-o1', 'arrays', 'Order the steps of two-pointer reversal', '["swap","move inward","stop when they meet"]', 6, 'order', 'easy', '[]', 1),
  ('arrays-s3', 'arrays', 'Binary search needs?', '["sorted input","linked list"]', 7, 'single', 'easy', '[]', 1),
  ('arrays-s4', 'arrays', 'Prefix sums give range sum in?', '["O(1)","O(n)"]', 8, 'single', 'easy', '[]', 1),
  ('arrays-s5', 'arrays', 'Kadane is?', '["greedy/DP","divide and conquer"]', 9, 'single', 'medium', '[]', 1),
  ('arrays-open', 'arrays', 'Explain amortised append', '[]', 10, 'open', 'hard', '[]', 5);
insert into public.quiz_answer_keys (question_id, correct_index, explanation, answer, rubric, model_answer) values
  ('arrays-m1', null, 'Front insert shifts', '{"indices":[0,1]}', '[]', null),
  ('arrays-n1', null, 'Kadane', '{"value":6,"tolerance":0}', '[]', null),
  ('arrays-t1', null, 'Kadane', '{"accept":["Kadane","Kadane''s algorithm"]}', '[]', null),
  ('arrays-o1', null, 'Swap then move', '{"order":[0,1,2]}', '[]', null),
  ('arrays-s3', 0, 'Sorted', '{"index":0}', '[]', null),
  ('arrays-s4', 0, 'Two lookups', '{"index":0}', '[]', null),
  ('arrays-s5', 0, 'DP', '{"index":0}', '[]', null),
  ('arrays-open', null, 'Doubling', '{}', '["mentions doubling","total cost O(n)","per-op O(1) average"]', 'Capacity doubles...');
`;

const CORRECT: Record<string, unknown> = {
  "arrays-q1": 0, "arrays-q2": 1, "arrays-m1": [1, 0], "arrays-n1": 6, "arrays-t1": "  kadane's ALGORITHM ",
  "arrays-o1": [0, 1, 2], "arrays-s3": 0, "arrays-s4": 0, "arrays-s5": 0, "arrays-open": "It doubles capacity.",
};

async function xpOf(t: TestDb, user: string) {
  const [row] = await t.admin<{ sum: string | null }>(`select sum(points) from xp_events where user_id = $1`, [user]);
  return Number(row.sum ?? 0);
}

describe("assessments", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await pairUp(t);
    await t.db.exec(EXTRA);
  });

  it("starts a topic test without leaking answer keys, and resumes instead of duplicating", async () => {
    const a = await t.rpc<Attempt>(ana, "start_assessment", { p_mode: "topic", p_topic: "arrays", p_seed: 42 });
    expect(a.status).toBe("active");
    expect(a.questions).toHaveLength(10);
    const raw = JSON.stringify(a);
    for (const leak of ["Kadane's algorithm", "indices", "tolerance", "Shift every element", "mentions doubling"]) expect(raw).not.toContain(leak);
    expect(a.questions.every((q) => q.key == null)).toBe(true);
    expect(a.questions.every((q) => q.hints.length === 0)).toBe(true);
    // Easy questions come first.
    expect(a.questions[0].type === "order" || ["arrays-s3", "arrays-s4", "arrays-o1"].includes(a.questions[0].id)).toBe(true);

    const again = await t.rpc<Attempt>(ana, "start_assessment", { p_mode: "topic", p_topic: "arrays" });
    expect(again.id).toBe(a.id);
    // Clients can never read keys directly.
    await expect(t.as(ana, `select * from quiz_answer_keys`)).rejects.toThrow("permission denied");
  });

  it("selects reproducibly from a seed", async () => {
    const a = await t.rpc<Attempt>(ana, "start_assessment", { p_mode: "quick", p_topic: "arrays", p_seed: 7 });
    const b = await t.rpc<Attempt>(ben, "start_assessment", { p_mode: "quick", p_topic: "arrays", p_seed: 7 });
    expect(a.questions.map((q) => q.id)).toEqual(b.questions.map((q) => q.id));
    expect(a.questions).toHaveLength(5);
    expect(a.questions.some((q) => q.type === "open")).toBe(false);
  });

  it("autosaves, counts changes and flags, then scores every format on the server", async () => {
    const a = await t.rpc<Attempt>(ana, "start_assessment", { p_mode: "topic", p_topic: "arrays", p_seed: 1 });
    await t.rpc(ana, "save_answer", { p_id: a.id, p_question: "arrays-q1", p_answer: 1 });
    await t.rpc(ana, "save_answer", { p_id: a.id, p_question: "arrays-q1", p_answer: 0, p_flag: true });
    for (const [qid, v] of Object.entries(CORRECT)) {
      if (qid !== "arrays-q1") await t.rpc(ana, "save_answer", { p_id: a.id, p_question: qid, p_answer: JSON.stringify(v), p_seconds: 20 });
    }
    const resumed = await t.rpc<Attempt>(ana, "get_assessment", { p_id: a.id });
    expect(resumed.answers["arrays-q1"]).toMatchObject({ v: 0, changes: 1 });
    expect(resumed.flags).toEqual(["arrays-q1"]);
    await expect(t.rpc(ana, "save_answer", { p_id: a.id, p_question: "nope", p_answer: "1" })).rejects.toThrow("invalid_question");

    const done = await t.rpc<Attempt>(ana, "submit_assessment", { p_id: a.id });
    expect(done).toMatchObject({ status: "submitted", correct: 9, graded: 9, scorePct: 100, alreadySubmitted: false });
    expect(done.result?.passed).toBe(true);
    expect(done.result?.topicScored).toBe(true);
    expect(done.xpAwarded).toBe(35); // quiz_pass 25 + quiz_perfect 10
    expect(done.questions.find((q) => q.id === "arrays-t1")?.key?.explanation).toBe("Kadane");

    const [tp] = await t.admin<{ quiz_best_pct: number }>(`select quiz_best_pct from topic_progress where user_id = $1 and topic_id = 'arrays'`, [ana]);
    expect(tp.quiz_best_pct).toBe(100);

    // Submitting again returns the stored result and never awards XP twice.
    const xp = await xpOf(t, ana);
    const twice = await t.rpc<Attempt>(ana, "submit_assessment", { p_id: a.id });
    expect(twice).toMatchObject({ alreadySubmitted: true, xpAwarded: 0, scorePct: 100 });
    expect(await xpOf(t, ana)).toBe(xp);
    await expect(t.rpc(ana, "save_answer", { p_id: a.id, p_question: "arrays-q1", p_answer: "1" })).rejects.toThrow("already_submitted");

    // A fresh pass on the same topic gives no second pass bonus.
    const b = await t.rpc<Attempt>(ana, "start_assessment", { p_mode: "topic", p_topic: "arrays", p_seed: 2 });
    for (const [qid, v] of Object.entries(CORRECT)) await t.rpc(ana, "save_answer", { p_id: b.id, p_question: qid, p_answer: JSON.stringify(v) });
    const second = await t.rpc<Attempt>(ana, "submit_assessment", { p_id: b.id });
    expect(second.xpAwarded).toBe(0);
  });

  it("keeps attempts private to their owner", async () => {
    const a = await t.rpc<Attempt>(ana, "start_assessment", { p_mode: "quick", p_topic: "arrays" });
    await expect(t.rpc(ben, "get_assessment", { p_id: a.id })).rejects.toThrow("not_found");
    await expect(t.rpc(ben, "save_answer", { p_id: a.id, p_question: a.questions[0].id, p_answer: "0" })).rejects.toThrow("not_found");
    await expect(t.rpc(ben, "submit_assessment", { p_id: a.id })).rejects.toThrow("not_found");
    await expect(t.as(ben, `select * from assessments`)).resolves.toHaveLength(0);
  });

  it("enforces the server deadline on timed tests and scores what was saved", async () => {
    const a = await t.rpc<Attempt>(ana, "start_assessment", { p_mode: "timed", p_topic: "arrays", p_count: 5, p_minutes: 5, p_seed: 3 });
    expect(a.expiresAt).not.toBeNull();
    await t.rpc(ana, "save_answer", { p_id: a.id, p_question: a.questions[0].id, p_answer: JSON.stringify(CORRECT[a.questions[0].id]) });
    await t.db.exec(`update assessments set expires_at = now() - interval '1 minute' where id = '${a.id}'`);
    await expect(t.rpc(ana, "save_answer", { p_id: a.id, p_question: a.questions[1].id, p_answer: "0" })).rejects.toThrow("time_up");
    const expired = await t.rpc<Attempt>(ana, "get_assessment", { p_id: a.id });
    expect(expired.status).toBe("submitted");
    expect(expired.correct).toBe(1);
  });

  it("schedules missed questions for the revision quiz and rewards due reviews once", async () => {
    const a = await t.rpc<Attempt>(ana, "start_assessment", { p_mode: "quick", p_topic: "arrays", p_seed: 5 });
    for (const q of a.questions) await t.rpc(ana, "save_answer", { p_id: a.id, p_question: q.id, p_answer: JSON.stringify("wrong") });
    const quick = await t.rpc<Attempt>(ana, "submit_assessment", { p_id: a.id });
    expect(quick.scorePct).toBe(0);
    expect(quick.result?.topicScored).toBe(false);
    const [tp] = await t.admin<{ c: string }>(`select count(*) c from topic_progress where user_id = $1 and quiz_best_pct is not null`, [ana]);
    expect(Number(tp.c)).toBe(0); // quick quizzes are practice

    await expect(t.rpc(ana, "start_assessment", { p_mode: "revision" })).rejects.toThrow("nothing_due");
    await t.db.exec(`update question_reviews set due_at = now() - interval '1 hour' where user_id = '${ana}'`);
    const rev = await t.rpc<Attempt>(ana, "start_assessment", { p_mode: "revision" });
    expect(rev.questions.map((q) => q.id).sort()).toEqual(a.questions.map((q) => q.id).sort());
    for (const q of rev.questions) await t.rpc(ana, "save_answer", { p_id: rev.id, p_question: q.id, p_answer: JSON.stringify(CORRECT[q.id]) });
    const done = await t.rpc<Attempt>(ana, "submit_assessment", { p_id: rev.id });
    expect(done.xpAwarded).toBe(15); // 5 × question_review (3)
    const [r] = await t.admin<{ step: number; due: boolean }>(
      `select min(step) step, bool_and(due_at > now()) due from question_reviews where user_id = $1`, [ana]);
    expect(r).toMatchObject({ step: 1, due: true });
  });

  it("lets learners self-review open answers against the rubric without XP", async () => {
    const a = await t.rpc<Attempt>(ana, "start_assessment", { p_mode: "topic", p_topic: "arrays", p_seed: 9 });
    expect(a.questions.some((q) => q.id === "arrays-open")).toBe(true);
    await t.rpc(ana, "save_answer", { p_id: a.id, p_question: "arrays-open", p_answer: JSON.stringify("It doubles") });
    await t.rpc(ana, "submit_assessment", { p_id: a.id });
    const xp = await xpOf(t, ana);
    await expect(t.rpc(ana, "rate_open_answer", { p_id: a.id, p_question: "arrays-open", p_score: 9 })).rejects.toThrow("invalid_score");
    await t.rpc(ana, "rate_open_answer", { p_id: a.id, p_question: "arrays-open", p_score: 1 });
    const [qa] = await t.admin<{ self_score: number }>(`select self_score from question_attempts where assessment_id = $1 and question_id = 'arrays-open'`, [a.id]);
    expect(qa.self_score).toBe(1);
    const [due] = await t.admin<{ c: string }>(`select count(*) c from question_reviews where user_id = $1 and question_id = 'arrays-open'`, [ana]);
    expect(Number(due.c)).toBe(1);
    expect(await xpOf(t, ana)).toBe(xp);
    await expect(t.rpc(ben, "rate_open_answer", { p_id: a.id, p_question: "arrays-open", p_score: 1 })).rejects.toThrow("not_found");
  });

  it("keeps the legacy single-choice quiz working on mixed-format topics", async () => {
    const r = await t.rpc<{ scorePct: number; total: number }>(ana, "submit_quiz", { p_topic: "arrays", p_answers: [0, 1, 0, 0, 0] });
    expect(r).toMatchObject({ scorePct: 100, total: 5 });
  });
  it("draws quick, topic and mastery tests from disjoint pools with sizes 5, 15 and 20", async () => {
    const rows: string[] = [];
    const pools: [string, number][] = [["quick", 7], ["topic", 18], ["mastery", 24]];
    for (const [pool, n] of pools)
      for (let i = 0; i < n; i++) rows.push(`('pool-${pool}-${i}', 'arrays', 'Pool question ${pool} ${i}', '["a","b"]', ${100 + rows.length}, 'single', 'medium', '[]', 1, '${pool}')`);
    await t.db.exec(`insert into public.quiz_questions (id, topic_id, prompt, options, sort_order, qtype, difficulty, hints, minutes, pool) values ${rows.join(",")};
      insert into public.quiz_answer_keys (question_id, correct_index, explanation, answer, rubric, model_answer)
      select id, 0, 'a', '{"index":0}', '[]', null from public.quiz_questions where id like 'pool-%';
      delete from public.quiz_answer_keys where question_id not like 'pool-%' and question_id in (select id from public.quiz_questions where topic_id = 'arrays');
      delete from public.quiz_questions where topic_id = 'arrays' and id not like 'pool-%';`);
    const seen = new Map<string, string>();
    for (const [mode, size] of [["quick", 5], ["topic", 15], ["mastery", 20]] as const) {
      const a = await t.rpc<Attempt>(ana, "start_assessment", { p_mode: mode, p_topic: "arrays", p_seed: 11 });
      expect(a.questions).toHaveLength(size);
      for (const q of a.questions) {
        expect(q.id.startsWith(`pool-${mode}-`)).toBe(true);
        expect(seen.has(q.id)).toBe(false);
        seen.set(q.id, mode);
      }
    }
  });
});
