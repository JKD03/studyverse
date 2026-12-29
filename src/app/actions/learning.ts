"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { callRpc } from "./helpers";
import { db, getUserId } from "@/lib/data/session";
import { friendlyError } from "@/lib/errors";
import type { ActionResult } from "@/lib/types";

const id = z.string().min(1).max(200);

export interface RewardResult {
  xpAwarded: number;
  newAchievements: string[];
  state?: string;
}

export async function markNotesRead(topicId: string): Promise<ActionResult<RewardResult>> {
  if (!id.safeParse(topicId).success) return { ok: false, error: "Invalid topic." };
  return callRpc("mark_notes_read", { p_topic: topicId }, [`/topics/${topicId}`, "/dashboard", "/roadmap"]);
}

export async function toggleChecklistItem(topicId: string, index: number, checked: boolean): Promise<ActionResult<RewardResult>> {
  const parsed = z.object({ topicId: id, index: z.number().int().min(0).max(50), checked: z.boolean() })
    .safeParse({ topicId, index, checked });
  if (!parsed.success) return { ok: false, error: "Invalid checklist item." };
  return callRpc("toggle_checklist_item", { p_topic: topicId, p_index: index, p_checked: checked },
    [`/topics/${topicId}`, "/dashboard"]);
}

const attemptSchema = z.object({
  problemId: id,
  result: z.enum(["solved", "solved_with_hints", "partial", "failed"]),
  hintsUsed: z.number().int().min(0).max(10),
  viewedSolution: z.boolean(),
  durationMinutes: z.number().int().min(0).max(600).nullable(),
  confidence: z.number().int().min(1).max(5).nullable(),
  notes: z.string().max(4000).nullable(),
  revisionId: z.string().uuid().nullable(),
});

export interface AttemptResult extends RewardResult {
  attemptId: string;
  independent: boolean;
  revision: { revisionId: string; outcome: "success" | "fail" } | null;
  topics: { topicId: string; state: string }[];
}

export async function logAttempt(input: z.input<typeof attemptSchema>): Promise<ActionResult<AttemptResult>> {
  const parsed = attemptSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const a = parsed.data;
  return callRpc("log_attempt", {
    p_problem: a.problemId, p_result: a.result, p_hints_used: a.hintsUsed, p_viewed_solution: a.viewedSolution,
    p_duration_minutes: a.durationMinutes, p_confidence: a.confidence, p_notes: a.notes, p_revision_id: a.revisionId,
  }, [`/problems/${a.problemId}`, "/problems", "/revision", "/dashboard", "/history", "/roadmap", "/roadmap/a2z"]);
}

export async function unmarkProblem(problemId: string): Promise<ActionResult<null>> {
  if (!id.safeParse(problemId).success) return { ok: false, error: "Invalid problem." };
  return callRpc("unmark_problem", { p_problem: problemId }, [
    `/problems/${problemId}`, "/problems", "/dashboard", "/history", "/roadmap", "/roadmap/a2z",
    "/roadmap/topics", "/topics/[topicId]/practice", "/revision", "/leaderboard",
  ]);
}

export interface QuizResult extends RewardResult {
  scorePct: number;
  correct: number;
  total: number;
  passed: boolean;
  passPct: number;
  results: { questionId: string; chosen: number; correctIndex: number; correct: boolean; explanation: string }[];
  topicReview: { revisionId: string } | null;
}

export async function submitQuiz(topicId: string, answers: number[], durationSeconds: number | null): Promise<ActionResult<QuizResult>> {
  const parsed = z.object({ topicId: id, answers: z.array(z.number().int().min(0).max(10)).min(1).max(50) })
    .safeParse({ topicId, answers });
  if (!parsed.success) return { ok: false, error: "Please answer every question." };
  return callRpc("submit_quiz", {
    p_topic: topicId, p_answers: answers, p_duration_seconds: durationSeconds ? Math.min(Math.round(durationSeconds), 86400) : null,
  }, [`/topics/${topicId}`, "/dashboard", "/revision"]);
}

export async function skipRevision(revisionId: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(revisionId).success) return { ok: false, error: "Invalid revision." };
  const r = await callRpc("skip_revision", { p_revision_id: revisionId }, ["/revision", "/dashboard"]);
  return r.ok ? { ok: true, data: undefined } : r;
}

// Notes are plain RLS-protected CRUD: the policy pins user_id to auth.uid().
const noteSchema = z.object({
  id: z.string().uuid().nullable(),
  topicId: id.nullable(),
  problemId: id.nullable(),
  content: z.string().trim().min(1, "Write something first").max(10000),
  visibility: z.enum(["private", "group"]),
});

export async function saveNote(input: z.input<typeof noteSchema>): Promise<ActionResult<string>> {
  const parsed = noteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  if (!(await getUserId())) return { ok: false, error: friendlyError("not_authenticated") };
  const n = parsed.data;
  if (!n.topicId && !n.problemId) return { ok: false, error: "Notes need a topic or problem." };
  const supabase = await db();
  const row = { topic_id: n.topicId, problem_id: n.problemId, content: n.content, visibility: n.visibility };
  const { data, error } = n.id
    ? await supabase.from("user_notes").update(row).eq("id", n.id).select("id").single()
    : await supabase.from("user_notes").insert(row).select("id").single();
  if (error) return { ok: false, error: friendlyError(error) };
  if (n.topicId) revalidatePath(`/topics/${n.topicId}`, "layout");
  if (n.problemId) revalidatePath(`/problems/${n.problemId}`);
  return { ok: true, data: data.id as string };
}

export async function deleteNote(noteId: string, path: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(noteId).success) return { ok: false, error: "Invalid note." };
  const supabase = await db();
  const { error } = await supabase.from("user_notes").delete().eq("id", noteId);
  if (error) return { ok: false, error: friendlyError(error) };
  if (path.startsWith("/")) revalidatePath(path, "layout");
  return { ok: true, data: undefined };
}
