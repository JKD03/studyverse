import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb, pairUp, USERS, type TestDb } from "./harness";

const { ana, ben, cy } = USERS;

async function totalXp(t: TestDb, user: string) {
  const [row] = await t.admin<{ sum: string | null }>(`select sum(points) from xp_events where user_id = $1`, [user]);
  return Number(row.sum ?? 0);
}

async function expectError(promise: Promise<unknown>, message: string | RegExp) {
  await expect(promise).rejects.toThrow(message);
}

describe("profiles and onboarding", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await t.createUser(ana, "Ana Lovelace");
  });

  it("creates a profile from the auth user and walks onboarding steps", async () => {
    const [p] = await t.as<{ display_name: string; onboarding_step: string }>(ana, `select * from profiles where id = $1`, [ana]);
    expect(p.display_name).toBe("Ana Lovelace");
    expect(p.onboarding_step).toBe("profile");

    await t.rpc(ana, "save_profile_basics", { p_display_name: "  Ana  ", p_language: "cpp", p_timezone: "Asia/Kolkata" });
    await t.rpc(ana, "choose_avatar", { p_avatar_id: "cat" });
    await t.rpc(ana, "create_group", { p_name: "Duo" });
    const [after] = await t.as<{ display_name: string; onboarding_step: string; avatar_id: string; timezone: string }>(
      ana, `select * from profiles where id = $1`, [ana]);
    expect(after).toMatchObject({ display_name: "Ana", onboarding_step: "done", avatar_id: "cat", timezone: "Asia/Kolkata" });
  });

  it("rejects invalid avatars, names and locked cosmetics", async () => {
    await expectError(t.rpc(ana, "choose_avatar", { p_avatar_id: "unicorn" }), "invalid_avatar");
    await expectError(t.rpc(ana, "save_profile_basics", { p_display_name: " ", p_language: "cpp" }), "invalid_display_name");
    await expectError(t.rpc(ana, "update_cosmetics", { p_accessory: "crown", p_tint: null }), "cosmetic_locked");
    await expect(t.rpc(ana, "update_cosmetics", { p_accessory: "bow", p_tint: null })).resolves.toMatchObject({ accessory: "bow" });
  });

  it("saves study-corner decor without touching accessories, and rejects locked items", async () => {
    await t.rpc(ana, "update_cosmetics", { p_accessory: "bow", p_tint: null });
    const saved = await t.rpc<{ decor: string[]; accessory: string }>(ana, "update_room_decor", { p_items: ["decor-plant", "decor-wall-mint"] });
    expect(saved.accessory).toBe("bow");
    expect(saved.decor.sort()).toEqual(["decor-plant", "decor-wall-mint"]);
    const again = await t.rpc<{ decor: string[]; accessory: string }>(ana, "update_cosmetics", { p_accessory: null, p_tint: null });
    expect(again.decor).toHaveLength(2);
    await expectError(t.rpc(ana, "update_room_decor", { p_items: ["decor-poster"] }), "cosmetic_locked");
    await expectError(t.rpc(ana, "update_room_decor", { p_items: ["decor-wall-mint", "decor-wall-lavender"] }), "one_wallpaper");
    await expectError(t.rpc(ana, "update_room_decor", { p_items: ["bow"] }), "cosmetic_locked");
  });

  it("does not let users write protected profile columns directly", async () => {
    await expectError(t.as(ana, `update profiles set onboarding_step = 'done' where id = $1`, [ana]), /permission denied/);
    await expectError(t.as(ana, `update profiles set cosmetics = '{"accessory":"crown"}' where id = $1`, [ana]), /permission denied/);
    await t.as(ana, `update profiles set display_name = 'Ana L' where id = $1`, [ana]);
  });
});

describe("groups and invitations", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
  });

  it("lets exactly two people share a group", async () => {
    await pairUp(t);
    const members = await t.as(ana, `select user_id from group_members where status = 'active'`);
    expect(members).toHaveLength(2);
    await expectError(t.rpc(ana, "create_invitation"), "group_full");
  });

  it("rejects reused, invalid, revoked and expired invitations", async () => {
    const token = await pairUp(t);
    await expectError(t.rpc(cy, "accept_invitation", { p_token: token }), "invitation_used");
    await expectError(t.rpc(cy, "accept_invitation", { p_token: "f".repeat(64) }), "invalid_invitation");
    await expectError(t.rpc(cy, "accept_invitation", { p_token: "not-a-token" }), "invalid_invitation");

    // Fresh group for Cy; expire its invitation.
    await t.rpc(cy, "create_group", { p_name: "Solo" });
    const inv = await t.rpc<{ token: string }>(cy, "create_invitation");
    await t.admin(`update group_invitations set expires_at = now() - interval '1 minute' where used_at is null and revoked_at is null`);
    const dan = "00000000-0000-4000-8000-00000000000d";
    await t.createUser(dan, "Dan");
    expect(await t.rpc(dan, "preview_invitation", { p_token: inv.token })).toMatchObject({ status: "expired" });
    await expectError(t.rpc(dan, "accept_invitation", { p_token: inv.token }), "invitation_expired");

    const inv2 = await t.rpc<{ token: string }>(cy, "create_invitation");
    await t.rpc(cy, "revoke_invitations");
    await expectError(t.rpc(dan, "accept_invitation", { p_token: inv2.token }), "invitation_revoked");
  });

  it("stores only a hash of the invitation token", async () => {
    await t.createUser(ana, "Ana");
    await t.rpc(ana, "create_group", { p_name: "G" });
    const inv = await t.rpc<{ token: string }>(ana, "create_invitation");
    const rows = await t.admin<{ token_hash: string }>(`select token_hash from group_invitations`);
    expect(rows[0].token_hash).not.toBe(inv.token);
    expect(rows[0].token_hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("hides private groups and their members from non-members", async () => {
    await pairUp(t);
    expect(await t.as(cy, `select * from study_groups`)).toHaveLength(0);
    expect(await t.as(cy, `select * from group_members`)).toHaveLength(0);
    expect(await t.as(cy, `select * from profiles`)).toHaveLength(1);
    expect(await t.as(ana, `select * from profiles`)).toHaveLength(2);
  });

  it("transfers ownership and resets onboarding when leaving", async () => {
    await pairUp(t);
    await t.rpc(ana, "leave_group");
    const [g] = await t.admin<{ owner_id: string }>(`select owner_id from study_groups`);
    expect(g.owner_id).toBe(ben);
    const [p] = await t.admin<{ onboarding_step: string }>(`select onboarding_step from profiles where id = $1`, [ana]);
    expect(p.onboarding_step).toBe("group");
    expect(await t.as(ana, `select * from profiles`)).toHaveLength(1);
  });
});

describe("authorization of activity data", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await pairUp(t);
    await t.rpc(ana, "log_attempt", { p_problem: "two-sum", p_result: "solved" });
  });

  it("shares progress with the partner but not with outsiders", async () => {
    expect(await t.as(ben, `select * from problem_attempts`)).toHaveLength(1);
    expect(await t.as(cy, `select * from problem_attempts`)).toHaveLength(0);
    expect(await t.as(cy, `select * from xp_events`)).toHaveLength(0);
    expect(await t.as(null, `select * from xp_events`).catch(() => [])).toHaveLength(0);
  });

  it("blocks direct writes to scoring tables", async () => {
    await expectError(
      t.as(ana, `insert into xp_events (user_id, event_type, points, dedupe_key) values ($1, 'x', 1000, 'cheat')`, [ana]),
      /permission denied/);
    await expectError(
      t.as(ana, `insert into problem_attempts (user_id, problem_id, result) values ($1, 'two-sum', 'solved')`, [ben]),
      /permission denied/);
    await expectError(t.as(ana, `update topic_progress set state = 'mastered'`), /permission denied/);
    await expectError(t.as(ben, `delete from problem_attempts`), /permission denied/);
  });

  it("never exposes quiz answer keys or internal functions", async () => {
    await expectError(t.as(ana, `select * from quiz_answer_keys`), /permission denied/);
    await expectError(t.as(ana, `select private.award_xp($1, 'solve_hard', 'x')`, [ana]), /permission denied/);
  });

  it("keeps private notes private and shares group notes", async () => {
    await t.as(ana, `insert into user_notes (topic_id, content, visibility) values ('arrays', 'secret', 'private')`);
    await t.as(ana, `insert into user_notes (topic_id, content, visibility) values ('arrays', 'shared tip', 'group')`);
    const benSees = await t.as<{ content: string }>(ben, `select content from user_notes`);
    expect(benSees.map((n) => n.content)).toEqual(["shared tip"]);
    await expectError(t.as(ben, `insert into user_notes (user_id, topic_id, content) values ($1, 'arrays', 'x')`, [ana]), /row-level security/);
    await t.as(ben, `update user_notes set content = 'hacked'`);
    const [still] = await t.admin<{ c: string }>(`select count(*) c from user_notes where content = 'hacked'`);
    expect(Number(still.c)).toBe(0);
  });
});

describe("XP and anti-cheat", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await pairUp(t);
  });

  it("awards solve XP once per problem and scales with independence", async () => {
    const first = await t.rpc<{ xpAwarded: number }>(ana, "log_attempt", { p_problem: "3sum", p_result: "solved_with_hints", p_hints_used: 2 });
    expect(first.xpAwarded).toBe(8);
    const second = await t.rpc<{ xpAwarded: number }>(ana, "log_attempt", { p_problem: "3sum", p_result: "solved" });
    expect(second.xpAwarded).toBe(20);
    const third = await t.rpc<{ xpAwarded: number }>(ana, "log_attempt", { p_problem: "3sum", p_result: "solved" });
    expect(third.xpAwarded).toBe(0);
    const events = await t.admin<{ c: string }>(`select count(*) c from xp_events where user_id = $1 and problem_id = '3sum'`, [ana]);
    expect(Number(events[0].c)).toBe(2);
  });

  it("treats viewing the solution as not independent", async () => {
    const r = await t.rpc<{ independent: boolean; xpAwarded: number }>(ana, "log_attempt",
      { p_problem: "two-sum", p_result: "solved", p_viewed_solution: true });
    expect(r.independent).toBe(false);
    expect(r.xpAwarded).toBe(4);
  });

  it("validates attempt inputs and rate limits spam", async () => {
    await expectError(t.rpc(ana, "log_attempt", { p_problem: "nope", p_result: "solved" }), "invalid_problem");
    await expectError(t.rpc(ana, "log_attempt", { p_problem: "two-sum", p_result: "solved", p_duration_minutes: 9999 }), "invalid_duration");
    await t.admin(`update app_config set value = '2' where key = 'attempts_per_hour_limit'`);
    await t.rpc(ana, "log_attempt", { p_problem: "two-sum", p_result: "failed" });
    await t.rpc(ana, "log_attempt", { p_problem: "two-sum", p_result: "failed" });
    await expectError(t.rpc(ana, "log_attempt", { p_problem: "two-sum", p_result: "failed" }), "rate_limited");
  });

  it("does not award XP for an already-awarded achievement or replayed notes", async () => {
    await t.rpc(ana, "mark_notes_read", { p_topic: "arrays" });
    const again = await t.rpc<{ xpAwarded: number }>(ana, "mark_notes_read", { p_topic: "arrays" });
    expect(again.xpAwarded).toBe(0);
    expect(await totalXp(t, ana)).toBe(5);
  });

  it("unlocks achievements once", async () => {
    const r = await t.rpc<{ newAchievements: string[] }>(ana, "log_attempt", { p_problem: "trapping-rain-water", p_result: "solved" });
    expect(r.newAchievements.sort()).toEqual(["first_hard", "first_independent", "first_solve"]);
    const r2 = await t.rpc<{ newAchievements: string[] }>(ana, "log_attempt", { p_problem: "two-sum", p_result: "solved" });
    expect(r2.newAchievements).toEqual([]);
    expect(await totalXp(t, ana)).toBe(40 + 10 + 5 + 5 + 20);
  });
});

describe("spaced repetition", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await pairUp(t);
  });

  it("schedules a review after a failure and rewards an on-time successful review", async () => {
    await t.rpc(ana, "log_attempt", { p_problem: "3sum", p_result: "failed" });
    const [rev] = await t.admin<{ id: string; step: number; reason: string; interval_days: number }>(
      `select * from revision_queue where user_id = $1 and status = 'pending'`, [ana]);
    expect(rev).toMatchObject({ step: 0, reason: "failed", interval_days: 1 });

    // Not due yet: a normal attempt does not consume the review.
    await t.rpc(ana, "log_attempt", { p_problem: "3sum", p_result: "solved_with_hints", p_hints_used: 1 });
    const pending = await t.admin(`select * from revision_queue where user_id = $1 and status = 'pending'`, [ana]);
    expect(pending).toHaveLength(1);

    await t.admin(`update revision_queue set due_at = now() - interval '1 hour' where id = $1`, [rev.id]);
    const r = await t.rpc<{ revision: { outcome: string }; xpAwarded: number }>(ana, "log_attempt",
      { p_problem: "3sum", p_result: "solved" });
    expect(r.revision.outcome).toBe("success");
    expect(r.xpAwarded).toBe(20 + 15);
    const [next] = await t.admin<{ step: number; interval_days: number }>(
      `select * from revision_queue where user_id = $1 and status = 'pending'`, [ana]);
    expect(next).toMatchObject({ step: 1, interval_days: 3 });
  });

  it("resets the interval after a failed review", async () => {
    await t.rpc(ana, "log_attempt", { p_problem: "two-sum", p_result: "solved" });
    const [rev] = await t.admin<{ id: string; step: number }>(`select * from revision_queue where user_id = $1`, [ana]);
    expect(rev.step).toBe(2);
    await t.rpc(ana, "log_attempt", { p_problem: "two-sum", p_result: "failed", p_revision_id: rev.id });
    const [next] = await t.admin<{ step: number }>(`select * from revision_queue where user_id = $1 and status = 'pending'`, [ana]);
    expect(next.step).toBe(0);
  });

  it("refuses to complete someone else's review", async () => {
    await t.rpc(ana, "log_attempt", { p_problem: "two-sum", p_result: "failed" });
    const [rev] = await t.admin<{ id: string }>(`select id from revision_queue where user_id = $1`, [ana]);
    await expectError(t.rpc(ben, "log_attempt", { p_problem: "two-sum", p_result: "solved", p_revision_id: rev.id }), "invalid_revision");
  });
});

describe("quizzes, completion and mastery", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await pairUp(t);
  });

  it("grades on the server and awards pass XP once", async () => {
    await expectError(t.rpc(ana, "submit_quiz", { p_topic: "arrays", p_answers: [0] }), "invalid_answers");
    const fail = await t.rpc<{ scorePct: number; passed: boolean; xpAwarded: number }>(ana, "submit_quiz", { p_topic: "arrays", p_answers: [1, 1] });
    expect(fail).toMatchObject({ scorePct: 50, passed: false, xpAwarded: 0 });
    const pass = await t.rpc<{ scorePct: number; xpAwarded: number; results: { explanation: string }[] }>(
      ana, "submit_quiz", { p_topic: "arrays", p_answers: [0, 1] });
    expect(pass.scorePct).toBe(100);
    expect(pass.xpAwarded).toBe(25 + 10 + 10); // pass + perfect + personal best (+50 over previous)
    expect(pass.results[0].explanation).toBe("Contiguous memory");
    const again = await t.rpc<{ xpAwarded: number }>(ana, "submit_quiz", { p_topic: "arrays", p_answers: [0, 1] });
    expect(again.xpAwarded).toBe(0);
  });

  it("separates completion from mastery", async () => {
    const states = async () => (await t.admin<{ state: string; mastery_score: number }>(
      `select state, mastery_score from topic_progress where user_id = $1 and topic_id = 'arrays'`, [ana]))[0];

    await t.rpc(ana, "mark_notes_read", { p_topic: "arrays" });
    expect((await states()).state).toBe("learning");
    await t.rpc(ana, "log_attempt", { p_problem: "two-sum", p_result: "solved_with_hints", p_hints_used: 1 });
    expect((await states()).state).toBe("practicing");
    await t.rpc(ana, "submit_quiz", { p_topic: "arrays", p_answers: [0, 1] });
    expect((await states()).state).toBe("completed"); // notes + quiz + 1/2 core solved (50%)

    // Mastery needs every core problem solved independently and a passed review.
    await t.rpc(ana, "log_attempt", { p_problem: "two-sum", p_result: "solved" });
    await t.rpc(ana, "log_attempt", { p_problem: "3sum", p_result: "solved" });
    expect((await states()).state).toBe("completed");
    await t.admin(`update revision_queue set due_at = now() - interval '1 hour' where user_id = $1 and problem_id = '3sum'`, [ana]);
    await t.rpc(ana, "log_attempt", { p_problem: "3sum", p_result: "solved" });
    const final = await states();
    expect(final.state).toBe("mastered");
    expect(final.mastery_score).toBeGreaterThanOrEqual(80);

    const xpTypes = await t.admin<{ event_type: string }>(`select event_type from xp_events where user_id = $1`, [ana]);
    expect(xpTypes.filter((e) => e.event_type === "topic_complete")).toHaveLength(1);
    expect(xpTypes.filter((e) => e.event_type === "topic_mastered")).toHaveLength(1);
    // Completing a topic schedules a whole-topic review.
    const reviews = await t.admin(`select * from revision_queue where user_id = $1 and topic_id = 'arrays'`, [ana]);
    expect(reviews).toHaveLength(1);
  });

  it("completes checklist topics and awards the duo bonus to both partners", async () => {
    for (const user of [ana, ben]) {
      await t.rpc(user, "mark_notes_read", { p_topic: "design-basics" });
      await t.rpc(user, "submit_quiz", { p_topic: "design-basics", p_answers: [0] });
      await t.rpc(user, "toggle_checklist_item", { p_topic: "design-basics", p_index: 0, p_checked: true });
    }
    await expectError(t.rpc(ana, "toggle_checklist_item", { p_topic: "design-basics", p_index: 5, p_checked: true }), "invalid_checklist_item");
    await t.rpc(ana, "toggle_checklist_item", { p_topic: "design-basics", p_index: 1, p_checked: true });
    const duoBefore = await t.admin(`select * from xp_events where event_type = 'duo_topic'`);
    expect(duoBefore).toHaveLength(0);
    await t.rpc(ben, "toggle_checklist_item", { p_topic: "design-basics", p_index: 1, p_checked: true });
    const duo = await t.admin<{ user_id: string }>(`select user_id from xp_events where event_type = 'duo_topic'`);
    expect(duo.map((d) => d.user_id).sort()).toEqual([ana, ben].sort());
    const ach = await t.admin(`select * from user_achievements where achievement_id = 'duo_first'`);
    expect(ach).toHaveLength(2);
  });
});

describe("focus sessions", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await pairUp(t);
  });

  it("measures duration on the server and only rewards real sessions", async () => {
    const short = await t.rpc<string>(ana, "start_session", { p_planned_minutes: 25 });
    await expectError(t.rpc(ana, "start_session", { p_planned_minutes: 25 }), "session_active");
    const r1 = await t.rpc<{ status: string; xpAwarded: number }>(ana, "end_session", { p_session_id: short });
    expect(r1).toMatchObject({ status: "abandoned", xpAwarded: 0 });

    const long = await t.rpc<string>(ana, "start_session", { p_planned_minutes: 50, p_goal: "Graphs" });
    await t.admin(`update study_sessions set started_at = now() - interval '3 hours' where id = $1`, [long]);
    const r2 = await t.rpc<{ status: string; minutes: number; xpAwarded: number }>(ana, "end_session", { p_session_id: long });
    expect(r2.minutes).toBe(65); // capped at plan + 15
    expect(r2.xpAwarded).toBe(10 + 5 * 2);
    await expectError(t.rpc(ana, "end_session", { p_session_id: long }), "invalid_session");
    await expectError(t.rpc(ben, "end_session", { p_session_id: long }), "invalid_session");
  });

  it("hides study sessions from the partner when status sharing is off", async () => {
    await t.rpc(ana, "start_session", { p_planned_minutes: 25 });
    expect(await t.as(ben, `select * from study_sessions`)).toHaveLength(1);
    await t.as(ana, `update profiles set preferences = preferences || '{"showStudyStatus": false}' where id = $1`, [ana]);
    expect(await t.as(ben, `select * from study_sessions`)).toHaveLength(0);
    expect(await t.as(ana, `select * from study_sessions`)).toHaveLength(1);
  });
});

describe("streaks", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
  });

  async function streak(days: string[], today: string) {
    const [row] = await t.admin<{ current_streak: number; longest_streak: number }>(
      `select * from private.streak_from_days($1::date[], $2::date)`, [days, today]);
    return row;
  }

  it("counts consecutive days and allows one rest day per week", async () => {
    expect(await streak([], "2026-11-10")).toEqual({ current_streak: 0, longest_streak: 0 });
    expect(await streak(["2026-11-08", "2026-11-09", "2026-11-10"], "2026-11-10")).toEqual({ current_streak: 3, longest_streak: 3 });
    // Yesterday counts as alive.
    expect((await streak(["2026-11-08", "2026-11-09"], "2026-11-10")).current_streak).toBe(2);
    // One missed day is forgiven.
    expect(await streak(["2026-11-07", "2026-11-08", "2026-11-10"], "2026-11-10")).toEqual({ current_streak: 3, longest_streak: 3 });
    // A second rest day within a week breaks the chain.
    expect((await streak(["2026-11-04", "2026-11-06", "2026-11-08"], "2026-11-08")).current_streak).toBe(1);
    // Two missed days in a row break it.
    expect((await streak(["2026-11-05", "2026-11-06"], "2026-11-09")).current_streak).toBe(0);
  });
});

describe("leaderboards and challenges", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await pairUp(t);
  });

  it("ranks lifetime and weekly XP separately and keeps lifetime after the week ends", async () => {
    await t.rpc(ana, "log_attempt", { p_problem: "3sum", p_result: "solved" });
    await t.rpc(ben, "log_attempt", { p_problem: "two-sum", p_result: "solved" });
    await t.admin(`update xp_events set created_at = now() - interval '14 days' where user_id = $1`, [ana]);
    const board = await t.as<{ user_id: string; lifetime_xp: string; weekly_xp: string }>(ana, `select * from group_leaderboard()`);
    const a = board.find((r) => r.user_id === ana)!;
    const b = board.find((r) => r.user_id === ben)!;
    expect(Number(a.lifetime_xp)).toBeGreaterThan(Number(b.lifetime_xp));
    expect(Number(a.weekly_xp)).toBe(0);
    expect(Number(b.weekly_xp)).toBeGreaterThan(0);
    expect(await t.as(cy, `select * from group_leaderboard()`)).toHaveLength(1);
  });

  it("reports per-topic standings for both partners", async () => {
    await t.rpc(ana, "log_attempt", { p_problem: "3sum", p_result: "solved" });
    await t.rpc(ben, "log_attempt", { p_problem: "two-sum", p_result: "failed" });
    const rows = await t.as<{ user_id: string; solved: string; attempted: string; xp: string }>(
      ben, `select * from topic_leaderboard('arrays')`);
    expect(rows).toHaveLength(2);
    expect(Number(rows.find((r) => r.user_id === ana)!.xp)).toBe(20);
    expect(Number(rows.find((r) => r.user_id === ben)!.attempted)).toBe(1);
    const grid = await t.as(ben, `select * from compare_topics()`);
    expect(grid.length).toBeGreaterThanOrEqual(2);
  });

  it("tracks shared challenges and only pays out once completed", async () => {
    await t.rpc(ana, "ensure_weekly_challenges");
    await t.rpc(ben, "ensure_weekly_challenges");
    const list = await t.rpc<{ id: string; scope: string; groupProgress: number }[]>(ana, "get_challenges");
    expect(list).toHaveLength(2);
    const shared = list.find((c) => c.scope === "shared")!;
    await expectError(t.rpc(ana, "claim_challenge", { p_challenge: shared.id }), "challenge_incomplete");
    await t.rpc(ana, "log_attempt", { p_problem: "two-sum", p_result: "solved" });
    await t.rpc(ben, "log_attempt", { p_problem: "3sum", p_result: "solved_with_hints", p_hints_used: 1 });
    const claimed = await t.rpc<{ xpAwarded: number }>(ana, "claim_challenge", { p_challenge: shared.id });
    expect(claimed.xpAwarded).toBe(40);
    const twice = await t.rpc<{ xpAwarded: number }>(ana, "claim_challenge", { p_challenge: shared.id });
    expect(twice.xpAwarded).toBe(0);
    await expectError(t.rpc(cy, "claim_challenge", { p_challenge: shared.id }), "invalid_challenge");
  });
});

describe("mock interviews", () => {
  let t: TestDb;
  beforeEach(async () => {
    t = await createTestDb();
    await pairUp(t);
  });

  it("runs a timed mock, scores it, and lets the partner review", async () => {
    const id = await t.rpc<string>(ana, "start_mock", { p_kind: "dsa" });
    await expectError(t.rpc(ana, "start_mock", { p_kind: "dsa" }), "mock_active");
    await expectError(t.rpc(ana, "complete_mock", { p_mock: id, p_rubric: { a: 9, b: 1, c: 1 }, p_solved_count: 1 }), "invalid_rubric");
    await t.admin(`update mock_interviews set started_at = now() - interval '40 minutes' where id = $1`, [id]);
    const r = await t.rpc<{ scorePct: number; xpAwarded: number }>(ana, "complete_mock", {
      p_mock: id, p_rubric: { problemSolving: 4, communication: 4, codeQuality: 4, testing: 4 }, p_solved_count: 1 });
    expect(r.scorePct).toBe(80); // 0.6 * 100 + 0.4 * 50
    expect(r.xpAwarded).toBe(30);
    await expectError(t.rpc(ana, "review_mock", { p_mock: id, p_rubric: { a: 1, b: 1, c: 1 } }), "invalid_mock");
    await expectError(t.rpc(cy, "review_mock", { p_mock: id, p_rubric: { a: 1, b: 1, c: 1 } }), "invalid_mock");
    const review = await t.rpc<{ partnerScorePct: number }>(ben, "review_mock", { p_mock: id, p_rubric: { a: 3, b: 3, c: 3 } });
    expect(review.partnerScorePct).toBe(67);

    const sd = await t.rpc<string>(ana, "start_mock", { p_kind: "behavioral" });
    const [row] = await t.admin<{ prompts: string[] }>(`select prompts from mock_interviews where id = $1`, [sd]);
    expect(row.prompts).toHaveLength(3);
  });
});
