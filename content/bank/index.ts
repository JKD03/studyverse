import type { QuizQuestion, TrackDef } from "../types";
import { dsaBankA } from "./dsa-a";
import { dsaBankB } from "./dsa-b";
import { hldBank } from "./hld";
import { lldBank } from "./lld";
import { dbBank } from "./db";
import { csBank } from "./cs";
import { sweBank } from "./swe";
import { projectsBank } from "./projects";
import { interviewBank } from "./interview";

/**
 * Extra assessment questions per topic, appended after each topic's original quiz. Question IDs
 * are positional, so add new questions at the END of a topic's list, never in the middle.
 */
const banks: Record<string, QuizQuestion[]>[] = [dsaBankA, dsaBankB, hldBank, lldBank, dbBank, csBank, sweBank, projectsBank, interviewBank];

export function withBank(tracks: TrackDef[]): TrackDef[] {
  const extra = new Map<string, QuizQuestion[]>();
  for (const b of banks) for (const [topic, qs] of Object.entries(b)) extra.set(topic, [...(extra.get(topic) ?? []), ...qs]);
  const known = new Set(tracks.flatMap((t) => t.topics.map((x) => x.id)));
  for (const id of extra.keys()) if (!known.has(id)) throw new Error(`Question bank refers to unknown topic "${id}"`);
  return tracks.map((t) => ({ ...t, topics: t.topics.map((topic) => ({ ...topic, quiz: [...topic.quiz, ...(extra.get(topic.id) ?? [])] })) }));
}
