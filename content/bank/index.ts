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
import { dsaBankC } from "./dsa-c";
import { dsaBankD } from "./dsa-d";
import { dsaBankE } from "./dsa-e";
import { dsaBankF } from "./dsa-f";
import { dsaBankG } from "./dsa-g";
import { dsaBankH } from "./dsa-h";
import { dsaBankI } from "./dsa-i";
import { dsaBankJ } from "./dsa-j";
import { dsaBankK } from "./dsa-k";
import { dsaBankL } from "./dsa-l";
import { dsaBankM } from "./dsa-m";
import { hldBankC } from "./hld-c";
import { hldBankD } from "./hld-d";
import { hldBankE } from "./hld-e";
import { lldBankC } from "./lld-c";
import { lldBankD } from "./lld-d";
import { dbBankC } from "./db-c";
import { csBankC } from "./cs-c";
import { csBankD } from "./cs-d";
import { sweBankC } from "./swe-c";
import { projectsBankC } from "./projects-c";
import { interviewBankC } from "./interview-c";
import { hldBankB } from "./hld-b";
import { lldBankB } from "./lld-b";
import { dbBankB } from "./db-b";
import { csBankB } from "./cs-b";
import { sweBankB, projectsBankB, interviewBankB } from "./swe-b";

/**
 * Extra assessment questions per topic, appended after each topic's original quiz. Question IDs
 * are positional, so add new questions at the END of a topic's list, never in the middle.
 */
const banks: Record<string, QuizQuestion[]>[] = [dsaBankA, dsaBankB, hldBank, lldBank, dbBank, csBank, sweBank, projectsBank, interviewBank,
  // Second wave, appended after every original bank so existing positional IDs never move.
  dsaBankC, dsaBankD, dsaBankE, dsaBankF, dsaBankG, dsaBankH, dsaBankI, dsaBankJ, dsaBankK, dsaBankL, dsaBankM, hldBankB, hldBankC, hldBankD, hldBankE, lldBankB, lldBankC, lldBankD, dbBankB, dbBankC, csBankB, csBankC, csBankD, sweBankB, sweBankC, projectsBankB, projectsBankC, interviewBankB, interviewBankC];

export function withBank(tracks: TrackDef[]): TrackDef[] {
  const extra = new Map<string, QuizQuestion[]>();
  for (const b of banks) for (const [topic, qs] of Object.entries(b)) extra.set(topic, [...(extra.get(topic) ?? []), ...qs]);
  const known = new Set(tracks.flatMap((t) => t.topics.map((x) => x.id)));
  for (const id of extra.keys()) if (!known.has(id)) throw new Error(`Question bank refers to unknown topic "${id}"`);
  return tracks.map((t) => ({ ...t, topics: t.topics.map((topic) => ({ ...topic, quiz: [...topic.quiz, ...(extra.get(topic.id) ?? [])] })) }));
}
