"use server";

import { z } from "zod";
import { callRpc } from "./helpers";
import type { ActionResult } from "@/lib/types";

/** Ticks a plan task or a sheet lesson. Problem tasks tick themselves from logged solves. */
export async function setRoadmapTick(itemId: string, done: boolean): Promise<ActionResult> {
  const parsed = z.object({ itemId: z.string().min(1).max(120), done: z.boolean() }).safeParse({ itemId, done });
  if (!parsed.success) return { ok: false, error: "Invalid roadmap item." };
  const r = await callRpc("set_roadmap_tick", { p_item: parsed.data.itemId, p_done: parsed.data.done }, ["/roadmap", "/roadmap/a2z"]);
  return r.ok ? { ok: true, data: undefined } : r;
}

/** Adds or removes minutes on a day of this week; returns the day's new total. */
export async function adjustStudyTime(day: string, minutes: number): Promise<ActionResult<number>> {
  const parsed = z.object({ day: z.iso.date(), minutes: z.number().int().min(-240).max(240) }).safeParse({ day, minutes });
  if (!parsed.success) return { ok: false, error: "Invalid study time." };
  return callRpc<number>("adjust_study_time", { p_day: parsed.data.day, p_minutes: parsed.data.minutes }, ["/roadmap"]);
}
