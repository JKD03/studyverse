// Curriculum source of truth. `npm run seed:generate` compiles these files into
// supabase/seed.sql, so adding a track, topic, problem or resource is a data change.

export type QuizKind = "concept" | "complexity" | "pattern" | "explain" | "scenario";

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  why: string;
  kind?: QuizKind;
}

export interface Resource {
  kind: "video" | "playlist" | "article" | "docs" | "book";
  title: string;
  url: string;
  instructor: string;
  description: string;
  platform?: string;
  language?: string;
  playlist?: string;
  primary?: boolean;
  /** Verified = title/channel/URL confirmed against the live source on `verifiedOn`. */
  verified?: boolean;
}

export interface CompletionRequirements {
  notes?: boolean;
  quizPct?: number;
  coreSolvedPct?: number;
  checklist?: boolean;
}

export interface MasteryRequirements {
  quizPct?: number;
  independentCorePct?: number;
  revisionsPassed?: number;
}

export interface TopicDef {
  id: string;
  title: string;
  kind?: "concept" | "pattern" | "case_study" | "exercise";
  summary: string;
  hours: number;
  objectives: string[];
  prereqs?: string[];
  /** Defaults to content/notes/<trackId>/<topicId>.md */
  notes?: string;
  checklist?: string[];
  quiz: QuizQuestion[];
  resources?: Resource[];
  completion?: CompletionRequirements;
  mastery?: MasteryRequirements;
}

export interface TrackDef {
  id: string;
  code: string;
  title: string;
  summary: string;
  overview: string;
  objectives: string[];
  completionCriteria: string;
  color: string;
  icon: string;
  topics: TopicDef[];
}

export type ProblemSet = "foundation" | "core" | "pattern" | "advanced" | "timed" | "revision" | "extension";
export type Difficulty = "easy" | "medium" | "hard";

export interface ProblemDef {
  slug: string;
  title: string;
  difficulty: Difficulty;
  pattern: string;
  minutes: number;
  topic: string;
  set: ProblemSet;
  hint?: string;
  premium?: boolean;
}

/** Compact problem constructor: p(slug, title, "E"|"M"|"H", pattern, minutes, set, hint?) */
export function problemsFor(topic: string, rows: [string, string, "E" | "M" | "H", string, number, ProblemSet, string?][]): ProblemDef[] {
  const diff = { E: "easy", M: "medium", H: "hard" } as const;
  return rows.map(([slug, title, d, pattern, minutes, set, hint]) => ({
    slug, title, difficulty: diff[d], pattern, minutes, topic, set, hint,
  }));
}

export const VERIFIED_ON = "2026-11-01";

export function yt(id: string, title: string, instructor: string, description: string, extra: Partial<Resource> = {}): Resource {
  return {
    kind: "video", url: `https://www.youtube.com/watch?v=${id}`, title, instructor, description,
    platform: "YouTube", verified: true, ...extra,
  };
}

export function ytList(id: string, title: string, instructor: string, description: string, extra: Partial<Resource> = {}): Resource {
  return {
    kind: "playlist", url: `https://www.youtube.com/playlist?list=${id}`, title, instructor, description,
    platform: "YouTube", verified: true, ...extra,
  };
}

export const BABBAR = "Love Babbar (CodeHelp - by Babbar)";
export const BABBAR_COURSE = "Complete C++ Placement DSA Course";
export const babbar = (id: string, title: string, description: string, primary = true) =>
  yt(id, title, BABBAR, description, { language: "Hindi", playlist: BABBAR_COURSE, primary });
