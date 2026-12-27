import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb, pairUp, USERS, type TestDb } from "./harness";

const { ana, ben, cy } = USERS;
type Progress = Record<string, { solved: string[]; ticks: string[] }>;

describe("roadmap", () => {
  let t: TestDb;
  const day = async (offset: number) =>
    (await t.admin<{ d: string }>(`select ((now() at time zone 'UTC')::date + $1::int)::text d`, [offset]))[0].d;

  beforeEach(async () => {
    t = await createTestDb();
    await pairUp(t);
    await t.admin(`insert into public.roadmap_items (id, kind) values ('w1-resume', 'task'), ('lesson-basic-hashing', 'lesson')`);
  });

  it("ticks and unticks tasks and lessons, without XP", async () => {
    await t.rpc(ana, "set_roadmap_tick", { p_item: "w1-resume", p_done: true });
    await t.rpc(ana, "set_roadmap_tick", { p_item: "w1-resume", p_done: true });
    await t.rpc(ana, "set_roadmap_tick", { p_item: "lesson-basic-hashing", p_done: true });
    expect((await t.rpc<Progress>(ana, "roadmap_progress"))[ana].ticks.sort()).toEqual(["lesson-basic-hashing", "w1-resume"]);
    await t.rpc(ana, "set_roadmap_tick", { p_item: "w1-resume", p_done: false });
    expect((await t.rpc<Progress>(ana, "roadmap_progress"))[ana].ticks).toEqual(["lesson-basic-hashing"]);
    expect(await t.admin(`select * from public.xp_events where user_id = $1`, [ana])).toHaveLength(0);
    await expect(t.rpc(ana, "set_roadmap_tick", { p_item: "nope", p_done: true })).rejects.toThrow("invalid_roadmap_item");
  });

  it("counts each solved problem once, for you and your partner only", async () => {
    await t.rpc(ana, "log_attempt", { p_problem: "two-sum", p_result: "solved" });
    await t.rpc(ana, "log_attempt", { p_problem: "two-sum", p_result: "solved_with_hints", p_hints_used: 1 });
    await t.rpc(ana, "log_attempt", { p_problem: "3sum", p_result: "failed" });
    const seen = await t.rpc<Progress>(ben, "roadmap_progress");
    expect(seen[ana].solved).toEqual(["two-sum"]);
    expect(seen[ben]).toEqual({ solved: [], ticks: [] });
    expect(Object.keys(await t.rpc<Progress>(cy, "roadmap_progress"))).toEqual([cy]);
  });

  it("can't be written directly, and signed-out visitors see nothing", async () => {
    await expect(t.as(ana, `insert into public.roadmap_ticks (user_id, item_id) values ($1, 'w1-resume')`, [ana])).rejects.toThrow();
    await expect(t.as(ana, `insert into public.study_time_entries (user_id, day, minutes) values ($1, current_date, 60)`, [ana])).rejects.toThrow();
    await expect(t.as(null, `select * from public.roadmap_ticks`)).rejects.toThrow();
    await expect(t.as(null, `select * from public.study_time_entries`)).rejects.toThrow();
    await expect(t.as(null, `select public.roadmap_progress()`)).rejects.toThrow();
  });

  it("adds manual study time on top of sessions and never goes below zero", async () => {
    const today = await day(0);
    const id = await t.rpc<string>(ana, "start_session", { p_planned_minutes: 180 });
    await t.admin(`update public.study_sessions set started_at = now() - interval '40 minutes' where id = $1`, [id]);
    await t.rpc(ana, "end_session", { p_session_id: id });
    await t.admin(`update public.study_sessions set ended_at = now() where id = $1`, [id]);
    expect(await t.rpc(ana, "adjust_study_time", { p_day: today, p_minutes: 15 })).toBe(55);
    // Removing also corrects a timer that was left running, but stops at zero.
    expect(await t.rpc(ana, "adjust_study_time", { p_day: today, p_minutes: -30 })).toBe(25);
    expect(await t.rpc(ana, "adjust_study_time", { p_day: today, p_minutes: -60 })).toBe(0);
    expect(await t.rpc(ana, "adjust_study_time", { p_day: today, p_minutes: 15 })).toBe(15);
  });

  it("only accepts days from this week, up to today", async () => {
    await expect(t.rpc(ana, "adjust_study_time", { p_day: await day(1), p_minutes: 15 })).rejects.toThrow("invalid_study_day");
    await expect(t.rpc(ana, "adjust_study_time", { p_day: await day(-7), p_minutes: 15 })).rejects.toThrow("invalid_study_day");
    await expect(t.rpc(ana, "adjust_study_time", { p_day: await day(0), p_minutes: 0 })).rejects.toThrow("invalid_study_minutes");
    await expect(t.rpc(ana, "adjust_study_time", { p_day: await day(0), p_minutes: 600 })).rejects.toThrow("invalid_study_minutes");
  });

  it("shares study time with your partner unless you hide your study status", async () => {
    await t.rpc(ana, "adjust_study_time", { p_day: await day(0), p_minutes: 45 });
    expect(await t.as(ben, `select minutes from public.study_time_entries`)).toEqual([{ minutes: 45 }]);
    expect(await t.as(cy, `select * from public.study_time_entries`)).toHaveLength(0);
    await t.as(ana, `update public.profiles set preferences = preferences || '{"showStudyStatus": false}' where id = $1`, [ana]);
    expect(await t.as(ben, `select * from public.study_time_entries`)).toHaveLength(0);
    expect(await t.as(ana, `select * from public.study_time_entries`)).toHaveLength(1);
  });

  it("keeps the sheet's own drills out of mock interviews", async () => {
    await t.admin(`update public.problems set platform = 'takeuforward' where id = 'trapping-rain-water'`);
    await t.admin(`insert into public.problems (id, title, url, difficulty, pattern, estimated_minutes) values ('lru', 'LRU', 'https://leetcode.com/problems/lru/', 'medium', 'design', 30)`);
    for (let i = 0; i < 6; i++) {
      const id = await t.rpc<string>(ana, "start_mock", { p_kind: "dsa" });
      const [m] = await t.admin<{ problem_ids: string[] }>(`select problem_ids from public.mock_interviews where id = $1`, [id]);
      expect(m.problem_ids).not.toContain("trapping-rain-water");
      await t.admin(`delete from public.mock_interviews where id = $1`, [id]);
    }
  });
});
