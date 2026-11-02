"use server";

import { z } from "zod";
import { callRpc } from "./helpers";
import type { ActionResult } from "@/lib/types";
import type { Assessment } from "@/lib/assessments";

const uuid = z.string().uuid();
const id = z.string().min(1).max(200);

const startSchema = z.object({
  mode: z.enum(["quick", "topic", "timed", "mastery", "track", "mixed", "revision"]),
  topicId: id.nullable(),
  trackId: id.nullable(),
  count: z.number().int().min(1).max(40).nullable(),
  minutes: z.number().int().min(1).max(240).nullable(),
  seed: z.number().int().min(0).max(2147483646).nullable(),
});

/** Starts (or resumes) an assessment. The server chooses the questions and owns the clock. */
export async function startAssessment(input: z.input<typeof startSchema>): Promise<ActionResult<{ id: string }>> {
  const p = startSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Those test settings aren't valid." };
  const r = await callRpc<Assessment>("start_assessment", {
    p_mode: p.data.mode, p_topic: p.data.topicId, p_track: p.data.trackId,
    p_count: p.data.count, p_minutes: p.data.minutes, p_seed: p.data.seed,
  });
  return r.ok ? { ok: true, data: { id: r.data.id } } : r;
}

const answerSchema = z.union([
  z.number().finite(),
  z.string().max(6000),
  z.array(z.number().int().min(0).max(20)).max(20),
  z.null(),
]);

/** Autosave one answer (and optionally the review flag). */
export async function saveAnswer(assessmentId: string, questionId: string, answer: unknown, flag: boolean | null, seconds: number | null):
  Promise<ActionResult<{ savedAt: string }>> {
  const p = z.object({ assessmentId: uuid, questionId: id, answer: answerSchema, flag: z.boolean().nullable(), seconds: z.number().int().min(0).max(7200).nullable() })
    .safeParse({ assessmentId, questionId, answer, flag, seconds });
  if (!p.success) return { ok: false, error: "That answer couldn't be saved." };
  return callRpc("save_answer", {
    p_id: p.data.assessmentId, p_question: p.data.questionId,
    p_answer: p.data.answer === null ? null : p.data.answer, p_flag: p.data.flag, p_seconds: p.data.seconds,
  });
}

/** Score on the server. Safe to call twice: the second call returns the stored result with no new XP. */
export async function submitAssessment(assessmentId: string): Promise<ActionResult<Assessment>> {
  if (!uuid.safeParse(assessmentId).success) return { ok: false, error: "That test isn't available." };
  return callRpc<Assessment>("submit_assessment", { p_id: assessmentId }, ["/dashboard", "/assess", "/revision", "/roadmap"]);
}

export async function rateOpenAnswer(assessmentId: string, questionId: string, score: number): Promise<ActionResult<null>> {
  const p = z.object({ a: uuid, q: id, s: z.number().int().min(0).max(20) }).safeParse({ a: assessmentId, q: questionId, s: score });
  if (!p.success) return { ok: false, error: "That score isn't valid." };
  return callRpc("rate_open_answer", { p_id: p.data.a, p_question: p.data.q, p_score: p.data.s });
}
