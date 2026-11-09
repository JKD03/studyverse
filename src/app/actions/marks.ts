"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db, getUserId } from "@/lib/data/session";
import { friendlyError } from "@/lib/errors";
import { MARK_COLORS, type StudyMark } from "@/lib/marks";
import type { ActionResult } from "@/lib/types";

const topicId = z.string().min(1).max(200);
const highlight = z.object({
  kind: z.literal("highlight"), topicId,
  quote: z.string().trim().min(1).max(2000), prefix: z.string().max(64), suffix: z.string().max(64),
  start: z.number().int().min(0), color: z.enum(MARK_COLORS), note: z.string().max(4000).nullable(),
  quoteMd: z.string().max(8000).nullable().optional(),
});
const video = z.object({
  kind: z.literal("video"), topicId, resourceId: z.string().min(1).max(200),
  timestamp: z.number().int().min(0).max(86400).nullable(), note: z.string().max(4000).nullable(),
});
const newMark = z.discriminatedUnion("kind", [highlight, video]);

/** Missing table = migration not applied yet; say so plainly instead of a generic error. */
const explain = (error: { message?: string; code?: string }) =>
  error.code === "42P01" || /study_marks/.test(error.message ?? "") ? "Highlights aren't set up on the server yet (database update pending)." : friendlyError(error);

function refresh(topic: string) {
  revalidatePath(`/topics/${topic}`, "layout");
  revalidatePath("/notebook");
}

export async function addMark(input: z.input<typeof newMark>): Promise<ActionResult<StudyMark>> {
  const parsed = newMark.safeParse(input);
  if (!parsed.success) return { ok: false, error: "That highlight couldn't be saved." };
  if (!(await getUserId())) return { ok: false, error: friendlyError("not_authenticated") };
  const m = parsed.data;
  const row: Record<string, unknown> = m.kind === "highlight"
    ? { topic_id: m.topicId, kind: m.kind, quote: m.quote, prefix: m.prefix, suffix: m.suffix, start_offset: m.start, color: m.color, note: m.note?.trim() || null, quote_md: m.quoteMd?.trim() || null }
    : { topic_id: m.topicId, kind: m.kind, resource_id: m.resourceId, timestamp_seconds: m.timestamp, note: m.note?.trim() || null };
  const supabase = await db();
  let { data, error } = await supabase.from("study_marks").insert(row).select("*").single();
  // Database without the highlight-format migration yet: keep the highlight, minus its formatting.
  if (error && "quote_md" in row && /quote_md/.test(error.message ?? "")) {
    delete row.quote_md;
    ({ data, error } = await supabase.from("study_marks").insert(row).select("*").single());
  }
  if (error) return { ok: false, error: explain(error) };
  refresh(m.topicId);
  return { ok: true, data: data as StudyMark };
}

export async function updateMark(id: string, patch: { note?: string | null; color?: string; timestamp?: number | null }): Promise<ActionResult> {
  const parsed = z.object({
    id: z.string().uuid(),
    note: z.string().max(4000).nullable().optional(), color: z.enum(MARK_COLORS).optional(), timestamp: z.number().int().min(0).max(86400).nullable().optional(),
  }).safeParse({ id, ...patch });
  if (!parsed.success) return { ok: false, error: "That change couldn't be saved." };
  const p = parsed.data;
  const supabase = await db();
  const { data, error } = await supabase.from("study_marks").update({
    ...(p.note !== undefined ? { note: p.note?.trim() || null } : {}),
    ...(p.color ? { color: p.color } : {}),
    ...(p.timestamp !== undefined ? { timestamp_seconds: p.timestamp } : {}),
  }).eq("id", p.id).select("topic_id").single();
  if (error) return { ok: false, error: explain(error) };
  refresh(data.topic_id as string);
  return { ok: true, data: undefined };
}

export async function deleteMark(id: string): Promise<ActionResult> {
  if (!z.string().uuid().safeParse(id).success) return { ok: false, error: "Invalid highlight." };
  const supabase = await db();
  const { data, error } = await supabase.from("study_marks").delete().eq("id", id).select("topic_id").single();
  if (error) return { ok: false, error: explain(error) };
  refresh(data.topic_id as string);
  return { ok: true, data: undefined };
}
