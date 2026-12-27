"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { callRpc } from "./helpers";
import { db, getUserId } from "@/lib/data/session";
import { friendlyError } from "@/lib/errors";
import type { ActionResult, Preferences } from "@/lib/types";
import { DASHBOARD_WIDGETS, normalizeTheme } from "@/lib/theme";
import { isPlanDate } from "@/lib/plan-dates";

// ---- Focus sessions -------------------------------------------------------
export async function startSession(plannedMinutes: number, goal: string, topicId: string | null): Promise<ActionResult<string>> {
  const parsed = z.object({ m: z.number().int().min(5).max(180), goal: z.string().max(200), topicId: z.string().max(200).nullable() })
    .safeParse({ m: plannedMinutes, goal, topicId });
  if (!parsed.success) return { ok: false, error: "Sessions can be 5–180 minutes." };
  return callRpc("start_session", { p_planned_minutes: parsed.data.m, p_goal: parsed.data.goal || null, p_topic: parsed.data.topicId },
    ["/study-room", "/dashboard", "/roadmap"]);
}

export async function endSession(sessionId: string, summary: string, abandon: boolean): Promise<ActionResult<{ status: string; minutes: number; xpAwarded: number; newAchievements: string[] }>> {
  if (!z.string().uuid().safeParse(sessionId).success) return { ok: false, error: "Invalid session." };
  return callRpc("end_session", { p_session_id: sessionId, p_summary: summary.slice(0, 1000) || null, p_abandon: abandon },
    ["/study-room", "/dashboard", "/history", "/roadmap"]);
}

// ---- Challenges -----------------------------------------------------------
export async function claimChallenge(challengeId: string): Promise<ActionResult<{ xpAwarded: number; newAchievements: string[] }>> {
  if (!z.string().uuid().safeParse(challengeId).success) return { ok: false, error: "Invalid challenge." };
  return callRpc("claim_challenge", { p_challenge: challengeId }, ["/challenges", "/dashboard", "/leaderboard"]);
}

// ---- Mock interviews --------------------------------------------------------
export async function startMock(kind: string): Promise<ActionResult> {
  const parsed = z.enum(["dsa", "system_design", "lld", "behavioral"]).safeParse(kind);
  if (!parsed.success) return { ok: false, error: "Unknown mock type." };
  const r = await callRpc<string>("start_mock", { p_kind: parsed.data }, ["/mock-interview"]);
  if (!r.ok) return r;
  redirect(`/mock-interview/${r.data}`);
}

const rubric = z.record(z.string().max(40), z.number().int().min(1).max(4));

export async function completeMock(mockId: string, scores: Record<string, number>, solvedCount: number | null, notes: string) {
  const parsed = z.object({ id: z.string().uuid(), scores: rubric, solved: z.number().int().min(0).max(5).nullable(), notes: z.string().max(4000) })
    .safeParse({ id: mockId, scores, solved: solvedCount, notes });
  if (!parsed.success) return { ok: false as const, error: "Please score every rubric item from 1 to 4." };
  return callRpc<{ scorePct: number; minutes: number; xpAwarded: number; newAchievements: string[] }>("complete_mock", {
    p_mock: mockId, p_rubric: parsed.data.scores, p_solved_count: parsed.data.solved, p_notes: parsed.data.notes || null,
  }, ["/mock-interview", `/mock-interview/${mockId}`, "/readiness", "/dashboard"]);
}

export async function reviewMock(mockId: string, scores: Record<string, number>, feedback: string) {
  const parsed = z.object({ id: z.string().uuid(), scores: rubric, feedback: z.string().max(4000) })
    .safeParse({ id: mockId, scores, feedback });
  if (!parsed.success) return { ok: false as const, error: "Please score every rubric item from 1 to 4." };
  return callRpc<{ partnerScorePct: number; xpAwarded: number }>("review_mock", {
    p_mock: mockId, p_rubric: parsed.data.scores, p_feedback: parsed.data.feedback || null,
  }, ["/mock-interview", `/mock-interview/${mockId}`, "/readiness"]);
}

// ---- Profile & settings -----------------------------------------------------
const settingsSchema = z.object({
  displayName: z.string().trim().min(1).max(40),
  language: z.enum(["cpp", "java", "python", "javascript", "go"]),
  timezone: z.string().max(64),
  targetDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  preferences: z.object({
    theme: z.enum(["ocean", "rose", "midnight", "light", "dark"]).transform(normalizeTheme).optional(),
    reducedMotion: z.boolean(),
    showStudyStatus: z.boolean(),
    dailyGoalMinutes: z.number().int().min(15).max(600),
    enable3d: z.boolean(),
    weeklyProblemGoal: z.number().int().min(1).max(100),
  }),
});

export async function updateSettings(input: z.input<typeof settingsSchema>): Promise<ActionResult> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const userId = await getUserId();
  if (!userId) return { ok: false, error: friendlyError("not_authenticated") };
  const s = parsed.data;
  const supabase = await db();
  // Merge, so keys saved elsewhere (pet, dashboard) survive a save of this form.
  const { data: current } = await supabase.from("profiles").select("preferences").eq("id", userId).single();
  // Column-level grants only allow these fields; RLS pins the row to the caller.
  const { error } = await supabase.from("profiles").update({
    display_name: s.displayName, preferred_language: s.language, timezone: s.timezone,
    target_date: s.targetDate, preferences: { ...(current?.preferences ?? {}), ...s.preferences } satisfies Preferences,
  }).eq("id", userId);
  if (error) return { ok: false, error: friendlyError(error) };
  revalidatePath("/", "layout");
  return { ok: true, data: undefined };
}

const prefsPatch = z.object({
  theme: z.enum(["ocean", "rose", "midnight"]).optional(),
  pet: z.object({ visible: z.boolean(), speech: z.boolean(), idle: z.boolean() }).partial().optional(),
  dashboard: z.object({ period: z.enum(["week", "all"]), hidden: z.array(z.enum(DASHBOARD_WIDGETS)).max(DASHBOARD_WIDGETS.length) }).partial().optional(),
  planStart: z.string().refine(isPlanDate).optional(),
}).strict();

/**
 * Saves one preference (theme, pet, dashboard, plan start) without touching the rest. The browser has
 * usually applied the change already; this makes it stick across devices and sessions.
 */
export async function updatePreferences(patch: z.input<typeof prefsPatch>): Promise<ActionResult> {
  const parsed = prefsPatch.safeParse(patch);
  if (!parsed.success) return { ok: false, error: "That setting isn't valid." };
  const userId = await getUserId();
  if (!userId) return { ok: false, error: friendlyError("not_authenticated") };
  const supabase = await db();
  const { data: current, error: readError } = await supabase.from("profiles").select("preferences").eq("id", userId).single();
  if (readError) return { ok: false, error: friendlyError(readError) };
  const prev = (current?.preferences ?? {}) as Preferences;
  const p = parsed.data;
  const next: Preferences = {
    ...prev,
    ...(p.theme ? { theme: p.theme } : {}),
    ...(p.pet ? { pet: { ...prev.pet, ...p.pet } } : {}),
    ...(p.dashboard ? { dashboard: { ...prev.dashboard, ...p.dashboard } } : {}),
    ...(p.planStart ? { planStart: p.planStart } : {}),
  };
  const { error } = await supabase.from("profiles").update({ preferences: next }).eq("id", userId);
  if (error) return { ok: false, error: friendlyError(error) };
  revalidatePath("/", "layout");
  return { ok: true, data: undefined };
}

export async function updateCosmetics(accessory: string | null, tint: string | null): Promise<ActionResult> {
  const v = z.string().max(40).nullable();
  if (!v.safeParse(accessory).success || !v.safeParse(tint).success) return { ok: false, error: "Invalid cosmetic." };
  const r = await callRpc("update_cosmetics", { p_accessory: accessory, p_tint: tint }, ["/characters/customize", "/dashboard"]);
  return r.ok ? { ok: true, data: undefined } : r;
}

export async function updateRoomDecor(items: string[]): Promise<ActionResult> {
  const parsed = z.array(z.string().max(40)).max(12).safeParse(items);
  if (!parsed.success) return { ok: false, error: "Invalid decor selection." };
  const r = await callRpc("update_room_decor", { p_items: parsed.data }, ["/characters/customize", "/dashboard", "/study-room"]);
  return r.ok ? { ok: true, data: undefined } : r;
}

export async function signOut() {
  const supabase = await db();
  await supabase.auth.signOut();
  redirect("/login?signed_out=1");
}
