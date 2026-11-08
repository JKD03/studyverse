import "server-only";
import { db } from "./session";
import type { StudyMark } from "@/lib/marks";

/**
 * Your highlights and saved videos (RLS limits rows to you). `available` is false until the
 * study_marks migration has been applied, so pages can explain rather than break.
 */
export async function getMarks(topicId?: string): Promise<{ marks: StudyMark[]; available: boolean }> {
  const supabase = await db();
  let q = supabase.from("study_marks").select("*").order("created_at");
  if (topicId) q = q.eq("topic_id", topicId);
  const { data, error } = await q.limit(2000);
  if (error) return { marks: [], available: false };
  return { marks: (data ?? []) as StudyMark[], available: true };
}
