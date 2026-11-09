import { dsaProblems } from "./dsa-problems";
import { dsaProblemsMore } from "./dsa-problems-more";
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

export const problems: ProblemDef[] = [...dsaProblems, ...dsaProblemsMore, ...lldProblems, ...dbProblems, ...csProblems];

export * from "./catalog";
export * from "./types";
