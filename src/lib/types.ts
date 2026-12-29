// Domain types mirroring supabase/migrations. Rows are cast to these at the data-access boundary.

export type LearningState = "not_started" | "learning" | "practicing" | "completed" | "mastered";
export type AttemptResult = "solved" | "solved_with_hints" | "partial" | "failed" | "unmarked";
export type Difficulty = "easy" | "medium" | "hard";
export type Language = "cpp" | "java" | "python" | "javascript" | "go";

export interface Preferences {
  /** "light" / "dark" are legacy values; read through normalizeTheme(). */
  theme: "ocean" | "rose" | "midnight" | "light" | "dark";
  reducedMotion: boolean;
  showStudyStatus: boolean;
  dailyGoalMinutes: number;
  enable3d: boolean;
  weeklyProblemGoal?: number;
  /** First day of the 12-week plan (YYYY-MM-DD). */
  planStart?: string;
  pet?: { visible?: boolean; speech?: boolean; idle?: boolean };
  dashboard?: { period?: "week" | "all"; hidden?: string[] };
}

export interface Cosmetics {
  accessory: string | null;
  tint: string | null;
  decor?: string[];
}

export interface Profile {
  id: string;
  display_name: string;
  avatar_id: string | null;
  preferred_language: Language;
  timezone: string;
  preferences: Preferences;
  cosmetics: Cosmetics;
  onboarding_step: "profile" | "character" | "group" | "done";
  target_date: string | null;
  created_at: string;
}

export interface StudyGroup {
  id: string;
  name: string;
  owner_id: string;
  created_at: string;
}

export interface Track {
  id: string;
  code: string;
  title: string;
  summary: string;
  overview_md: string;
  objectives: string[];
  completion_criteria: string;
  estimated_hours: number;
  color: string;
  icon: string;
  sort_order: number;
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

export interface Topic {
  id: string;
  track_id: string;
  title: string;
  kind: "concept" | "pattern" | "case_study" | "exercise";
  summary: string;
  objectives: string[];
  estimated_hours: number;
  checklist: string[];
  completion_requirements: CompletionRequirements;
  mastery_requirements: MasteryRequirements;
  sort_order: number;
}

export interface Resource {
  id: string;
  topic_id: string | null;
  track_id: string | null;
  kind: "video" | "playlist" | "article" | "docs" | "book";
  title: string;
  url: string;
  instructor: string;
  platform: string;
  language: string | null;
  description: string;
  playlist_title: string | null;
  is_primary: boolean;
  verification_status: "verified" | "unverified" | "broken";
  verified_at: string | null;
  sort_order: number;
}

export interface Problem {
  id: string;
  title: string;
  /** Where the statement lives: "leetcode", "gfg", "dsamaster" or "takeuforward". */
  platform: string;
  url: string;
  difficulty: Difficulty;
  pattern: string;
  tags: string[];
  estimated_minutes: number;
  hint: string | null;
  is_premium: boolean;
}

export interface ProblemTopic {
  problem_id: string;
  topic_id: string;
  problem_set: "foundation" | "core" | "pattern" | "advanced" | "timed" | "revision" | "extension";
  is_core: boolean;
  sort_order: number;
}

export interface Attempt {
  id: string;
  user_id: string;
  problem_id: string;
  attempted_at: string;
  result: AttemptResult;
  hints_used: number;
  viewed_solution: boolean;
  duration_minutes: number | null;
  confidence: number | null;
  notes: string | null;
  is_revision: boolean;
  independent: boolean;
}

export interface TopicProgress {
  user_id: string;
  topic_id: string;
  state: LearningState;
  notes_read_at: string | null;
  quiz_best_pct: number | null;
  quiz_passed_at: string | null;
  completed_at: string | null;
  mastered_at: string | null;
  mastery_score: number;
  last_activity_at: string;
}

export interface RevisionItem {
  id: string;
  user_id: string;
  problem_id: string | null;
  topic_id: string | null;
  due_at: string;
  interval_days: number;
  step: number;
  reason: "failed" | "hinted" | "scheduled" | "topic_review";
  status: "pending" | "done" | "skipped";
  outcome: "success" | "fail" | null;
  created_at: string;
  completed_at: string | null;
}

export interface XpEvent {
  id: string;
  user_id: string;
  event_type: string;
  points: number;
  topic_id: string | null;
  problem_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface LeaderboardRow {
  user_id: string;
  display_name: string;
  avatar_id: string | null;
  cosmetics: Cosmetics;
  lifetime_xp: number;
  weekly_xp: number;
  level: number;
  solved: number;
  independent_solved: number;
  attempts: number;
  topics_completed: number;
  topics_mastered: number;
  current_streak: number;
  longest_streak: number;
  revision_streak: number;
}

export interface TopicStanding {
  user_id: string;
  xp: number;
  attempted: number;
  solved: number;
  independent_solved: number;
  attempts: number;
  state: LearningState;
  mastery_score: number;
  quiz_best_pct: number | null;
  core_total: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  xp_reward: number;
  sort_order: number;
}

export interface StudySession {
  id: string;
  user_id: string;
  group_id: string | null;
  topic_id: string | null;
  goal: string | null;
  planned_minutes: number;
  started_at: string;
  ended_at: string | null;
  duration_minutes: number | null;
  status: "active" | "completed" | "abandoned";
  summary: string | null;
}

export interface MockInterview {
  id: string;
  user_id: string;
  kind: "dsa" | "system_design" | "lld" | "behavioral";
  status: "in_progress" | "completed" | "abandoned";
  time_limit_minutes: number;
  problem_ids: string[];
  prompts: string[];
  started_at: string;
  ended_at: string | null;
  duration_minutes: number | null;
  rubric: Record<string, number> | null;
  score_pct: number | null;
  solved_count: number | null;
  notes: string | null;
  reviewer_id: string | null;
  partner_rubric: Record<string, number> | null;
  partner_score_pct: number | null;
  partner_feedback: string | null;
}

export interface ChallengeView {
  id: string;
  title: string;
  description: string;
  metric: string;
  target: number;
  scope: "individual" | "shared";
  xpReward: number;
  startsAt: string;
  endsAt: string;
  groupProgress: number;
  members: { userId: string; progress: number; claimedAt: string | null }[];
}

export interface UserNote {
  id: string;
  user_id: string;
  topic_id: string | null;
  problem_id: string | null;
  content: string;
  visibility: "private" | "group";
  created_at: string;
  updated_at: string;
}

export interface QuizQuestion {
  id: string;
  topic_id: string;
  kind: string;
  prompt: string;
  options: string[];
  sort_order: number;
}

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };
