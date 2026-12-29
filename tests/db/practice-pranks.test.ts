import { describe, expect, it } from "vitest";
import { createTestDb, pairUp, USERS } from "./harness";
import { COMPETITIVE_EVENTS } from "../../src/lib/competition";

const { ana, ben, cy } = USERS;

describe("practice corrections and weekly battle", () => {
  it("unmarks every solve for just the caller, preserving notes and one-time XP", async () => {
    const t = await createTestDb();
    await pairUp(t);
    const solve = { p_problem: "two-sum", p_result: "solved", p_notes: "complements" };
    await t.rpc(ana, "log_attempt", solve);
    await t.rpc(ana, "log_attempt", { ...solve, p_result: "solved_with_hints", p_hints_used: 1 });
    await t.rpc(ben, "log_attempt", solve);
    for (let i = 0; i < 2; i++) await t.rpc(ana, "unmark_problem", { p_problem: "two-sum" });
    const progress = await t.rpc<Record<string, { solved: string[] }>>(ana, "roadmap_progress");
    expect(progress[ana].solved).toEqual([]);
    expect(progress[ben].solved).toEqual(["two-sum"]);
    expect(await t.as(ana, "select * from problem_attempts where user_id = auth.uid() and not independent and notes = 'complements' and unmarked_from is not null")).toHaveLength(2);
    expect(await t.rpc(ana, "log_attempt", solve)).toMatchObject({ xpAwarded: 0 });
    expect(await t.rpc(ana, "roadmap_progress")).toMatchObject({ [ana]: { solved: ["two-sum"] } });
  });

  it("only allows the weekly leader to queue a single private delivery for their partner", async () => {
    const t = await createTestDb();
    await pairUp(t);
    const send = (id: string) => t.rpc(id, "send_battle_prank", { p_kind: "duck" });
    await expect(send(ana)).rejects.toThrow("lead_required");
    await t.admin("insert into xp_events(user_id,event_type,points,dedupe_key,created_at) values ($1,'notes_read',50,'read',now()),($1,'solve_hard',30,'last',now()-interval '8 days')", [ana]);
    await expect(send(ana)).rejects.toThrow("lead_required");
    await t.rpc(ana, "log_attempt", { p_problem: "two-sum", p_result: "solved" });
    await expect(send(ben)).rejects.toThrow("lead_required");
    await expect(send(cy)).rejects.toThrow("lead_required");
    await expect(t.rpc(ana, "send_battle_prank", { p_kind: "other" })).rejects.toThrow("invalid_prank");
    await send(ana);
    await expect(send(ana)).rejects.toThrow("prank_pending");
    expect(await t.rpc(ana, "claim_battle_prank")).toBeNull();
    expect(await t.rpc(cy, "claim_battle_prank")).toBeNull();
    const scene = await t.rpc<{ id: string; kind: string }>(ben, "claim_battle_prank");
    expect(scene.kind).toBe("duck");
    expect(await t.rpc(ben, "claim_battle_prank")).toBeNull();
    await t.rpc(cy, "finish_battle_prank", { p_id: scene.id });
    await t.admin("update private.battle_pranks set claimed_until = now() - interval '1 minute'");
    expect(await t.rpc(ben, "claim_battle_prank")).toEqual(scene);
    await t.rpc(ben, "finish_battle_prank", { p_id: scene.id });
    expect(await t.admin("select * from private.battle_pranks")).toHaveLength(0);
    await expect(t.as(null, "select public.claim_battle_prank()")).rejects.toThrow();
    const [fn] = await t.admin<{ body: string }>("select pg_get_functiondef('public.send_battle_prank(text)'::regprocedure) body");
    for (const event of COMPETITIVE_EVENTS) expect(fn.body).toContain(`'${event}'`);
  });
});
