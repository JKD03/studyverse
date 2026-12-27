import { dsaProblems } from "./dsa-problems";
import { dsaProblemsMore } from "./dsa-problems-more";
import { sheetProblems } from "./sheet-problems";
import { dsamasterProblems } from "./dsamaster-problems";
import { masteryProblems } from "./mastery-problems";
import { striverProblems } from "./striver-sheet";
import { dsaTrack, dsaTrackResources } from "./dsa";
import { hldTrack, hldTrackResources } from "./hld";
import { lldTrack, lldTrackResources, lldProblems } from "./lld";
import { dbTrack, dbTrackResources, dbProblems } from "./db";
import { csTrack, csTrackResources, csProblems } from "./cs";
import { sweTrack, sweTrackResources } from "./swe";
import { projectsTrack } from "./projects";
import { interviewTrack } from "./interview";
import { withBank } from "./bank";
import type { ProblemDef, Resource, TrackDef } from "./types";

export const tracks: TrackDef[] = withBank([dsaTrack, hldTrack, lldTrack, dbTrack, csTrack, sweTrack, projectsTrack, interviewTrack]);

export const trackResources: Record<string, Resource[]> = {
  dsa: dsaTrackResources,
  hld: hldTrackResources,
  lld: lldTrackResources,
  db: dbTrackResources,
  cs: csTrackResources,
  swe: sweTrackResources,
};

// LeetCode problems renamed since they were added. Our slug is a stable id (progress refers to
// it), so keep it and point at the problem's current page.
const RENAMED: Record<string, string> = { "classes-more-than-5-students": "classes-with-at-least-5-students" };
const baseProblems: ProblemDef[] = [...dsaProblems, ...dsaProblemsMore, ...sheetProblems, ...dsamasterProblems, ...lldProblems, ...dbProblems, ...csProblems]
  .map((p) => (RENAMED[p.slug] ? { ...p, url: `https://leetcode.com/problems/${RENAMED[p.slug]}/` } : p));
const renamedTargets = new Set(Object.values(RENAMED));
const baseSlugs = new Set(baseProblems.map((p) => p.slug));
// The mastery list overlaps earlier lists on purpose; keep each problem in its first topic.
export const problems: ProblemDef[] = [...baseProblems, ...masteryProblems.filter((p) => !baseSlugs.has(p.slug) && !renamedTargets.has(p.slug)), ...striverProblems];

export * from "./catalog";
export * from "./striver-sheet";
export * from "./roadmap-plan";
export * from "./types";
