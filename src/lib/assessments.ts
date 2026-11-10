// Shared shapes for the assessment engine (see supabase/migrations/*_assessments.sql).

export type AssessmentMode = "quick" | "topic" | "timed" | "mastery" | "track" | "mixed" | "revision";
export type QuestionType = "single" | "multi" | "numeric" | "text" | "order" | "open";
export type Answer = number | number[] | string | null;

export interface AssessmentKey {
  answer: { index?: number; indices?: number[]; value?: number; tolerance?: number; accept?: string[]; order?: number[] };
  explanation: string;
  optionNotes: string[];
  modelAnswer: string | null;
  rubric: string[];
}

export interface AssessmentQuestion {
  id: string;
  topicId: string;
  topicTitle: string;
  type: QuestionType;
  difficulty: "easy" | "medium" | "hard";
  prompt: string;
  context: string | null;
  options: string[];
  minutes: number;
  concepts: string[];
  hints: string[];
  key: AssessmentKey | null;
  outcome: { correct: boolean | null; answered: boolean; selfScore: number | null } | null;
}

export interface AssessmentResult {
  byTopic: Record<string, { correct: number; graded: number }>;
  byDifficulty: Partial<Record<"easy" | "medium" | "hard", { correct: number; graded: number }>>;
  passPct: number;
  passed: boolean;
  topicScored: boolean;
  state: string | null;
  reviewsAdvanced: number;
  newAchievements: string[] | null;
}

export interface Assessment {
  id: string;
  mode: AssessmentMode;
  topicId: string | null;
  trackId: string | null;
  status: "active" | "submitted";
  seed: number;
  estMinutes: number;
  timeLimitSeconds: number | null;
  startedAt: string;
  expiresAt: string | null;
  serverNow: string;
  submittedAt: string | null;
  answers: Record<string, { v: Answer; at: string; changes: number; seconds: number }>;
  flags: string[];
  scorePct: number | null;
  correct: number | null;
  graded: number | null;
  xpAwarded: number;
  result: AssessmentResult | null;
  questions: AssessmentQuestion[];
  alreadySubmitted?: boolean;
}

/** Questions the server draws per topic-scoped mode (see start_assessment); fewer only if the topic's pool is smaller. */
export const TOPIC_MODE_SIZE = { quick: 5, topic: 15, mastery: 20 } as const;

export const MODES: Record<AssessmentMode, { label: string; blurb: string; counts: boolean }> = {
  quick: { label: "Quick quiz", blurb: "5 warm-up questions with hints. Practice only, doesn't change your score.", counts: false },
  topic: { label: "Topic test", blurb: "15 questions, none shared with the quick quiz or mastery test. Counts towards completion.", counts: true },
  timed: { label: "Timed challenge", blurb: "Pick the length and the clock. The server keeps time.", counts: true },
  mastery: { label: "Mastery test", blurb: "20 of the hardest questions, including written answers. 80%+ earns the mastery bonus.", counts: true },
  track: { label: "Track assessment", blurb: "Questions from every topic in a track.", counts: true },
  mixed: { label: "Mixed interview test", blurb: "Across all tracks, like a real interview loop.", counts: true },
  revision: { label: "Revision quiz", blurb: "Questions you missed, back on a spaced schedule.", counts: true },
};

export const TYPE_LABEL: Record<QuestionType, string> = {
  single: "Choose one", multi: "Select all that apply", numeric: "Number", text: "Short answer", order: "Put in order", open: "Written answer",
};

/** True when a saved value counts as answered. */
export function isAnswered(v: Answer | undefined): boolean {
  if (v === null || v === undefined) return false;
  if (typeof v === "string") return v.trim().length > 0;
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

export function formatDuration(minutes: number) {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  return `${h} h${minutes % 60 ? ` ${minutes % 60} min` : ""}`;
}

export function scopeLabel(a: Pick<Assessment, "mode" | "topicId" | "trackId">, titles: { topic?: string | null; track?: string | null }) {
  if (a.mode === "mixed") return "All tracks";
  if (a.mode === "revision") return "Due for review";
  return titles.topic ?? titles.track ?? "";
}
