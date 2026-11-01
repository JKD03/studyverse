import type { LearningState } from "./types";

/**
 * Interview-readiness model. Every score is a weighted average of *available* evidence
 * components, so missing evidence lowers confidence rather than silently scoring zero.
 * This is a self-assessment aid; it does not predict hiring outcomes.
 */

export interface ReadinessInput {
  tracks: { id: string; title: string }[];
  topics: { id: string; track_id: string }[];
  progress: { topic_id: string; state: LearningState; mastery_score: number; quiz_best_pct: number | null }[];
  coreByTopic: Record<string, number>;
  independentCoreByTopic: Record<string, number>;
  /** Completed revisions with the track they belong to. */
  revisions: { track_id: string; outcome: "success" | "fail" }[];
  mocks: { kind: "dsa" | "system_design" | "lld" | "behavioral"; score_pct: number | null; partner_score_pct: number | null; ended_at: string | null }[];
}

export type ComponentKey = "completion" | "mastery" | "assessment" | "independence" | "retention" | "mocks";

export interface ReadinessComponent {
  key: ComponentKey;
  label: string;
  weight: number;
  score: number | null;
  evidence: string;
}

export interface AreaReadiness {
  trackId: string;
  title: string;
  score: number;
  confidence: "low" | "medium" | "high";
  components: ReadinessComponent[];
  nextAction: string;
}

export const AREA_WEIGHTS: Record<string, number> = {
  dsa: 30, hld: 20, lld: 12, interview: 12, db: 8, cs: 8, swe: 5, projects: 5,
};

const MOCK_AREA: Record<string, ReadinessInput["mocks"][number]["kind"]> = {
  dsa: "dsa", hld: "system_design", lld: "lld", interview: "behavioral",
};

const COMPONENT_WEIGHTS: Record<ComponentKey, number> = {
  completion: 15, mastery: 20, assessment: 15, independence: 15, retention: 15, mocks: 20,
};

const DONE: LearningState[] = ["completed", "mastered"];
const round = (n: number) => Math.round(n);

export function computeAreaReadiness(input: ReadinessInput, trackId: string): AreaReadiness {
  const track = input.tracks.find((t) => t.id === trackId);
  const topics = input.topics.filter((t) => t.track_id === trackId);
  const progressById = new Map(input.progress.map((p) => [p.topic_id, p]));
  const components: ReadinessComponent[] = [];

  const done = topics.filter((t) => DONE.includes(progressById.get(t.id)?.state ?? "not_started")).length;
  components.push({
    key: "completion", label: "Curriculum completion", weight: COMPONENT_WEIGHTS.completion,
    score: topics.length ? (done / topics.length) * 100 : null,
    evidence: `${done} of ${topics.length} topics completed`,
  });

  const masteryScores = topics.map((t) => progressById.get(t.id)?.mastery_score ?? 0);
  components.push({
    key: "mastery", label: "Topic mastery", weight: COMPONENT_WEIGHTS.mastery,
    score: topics.length ? masteryScores.reduce((a, b) => a + b, 0) / topics.length : null,
    evidence: `${topics.filter((t) => progressById.get(t.id)?.state === "mastered").length} topics mastered; average mastery score across all topics`,
  });

  const quizzes = topics.map((t) => progressById.get(t.id)?.quiz_best_pct).filter((x): x is number => x !== null && x !== undefined);
  components.push({
    key: "assessment", label: "Assessment accuracy", weight: COMPONENT_WEIGHTS.assessment,
    score: quizzes.length ? quizzes.reduce((a, b) => a + b, 0) / quizzes.length : null,
    evidence: quizzes.length ? `best scores on ${quizzes.length} topic assessments` : "no assessments taken yet",
  });

  const core = topics.reduce((s, t) => s + (input.coreByTopic[t.id] ?? 0), 0);
  if (core > 0) {
    const indep = topics.reduce((s, t) => s + Math.min(input.independentCoreByTopic[t.id] ?? 0, input.coreByTopic[t.id] ?? 0), 0);
    components.push({
      key: "independence", label: "Independent solves", weight: COMPONENT_WEIGHTS.independence,
      score: (indep / core) * 100, evidence: `${indep} of ${core} core problems solved without hints or solutions`,
    });
  }

  const revs = input.revisions.filter((r) => r.track_id === trackId);
  const passed = revs.filter((r) => r.outcome === "success").length;
  components.push({
    key: "retention", label: "Revision retention", weight: COMPONENT_WEIGHTS.retention,
    score: revs.length >= 3 ? (passed / revs.length) * 100 : null,
    evidence: revs.length >= 3 ? `${passed} of ${revs.length} spaced reviews passed` : `${revs.length} reviews so far (need 3+ to score)`,
  });

  const mockKind = MOCK_AREA[trackId];
  if (mockKind) {
    const mocks = input.mocks
      .filter((m) => m.kind === mockKind && (m.partner_score_pct ?? m.score_pct) !== null)
      .sort((a, b) => (b.ended_at ?? "").localeCompare(a.ended_at ?? ""))
      .slice(0, 3);
    const scores = mocks.map((m) => (m.partner_score_pct ?? m.score_pct) as number);
    const partnerReviewed = mocks.filter((m) => m.partner_score_pct !== null).length;
    components.push({
      key: "mocks", label: "Timed mock interviews", weight: COMPONENT_WEIGHTS.mocks,
      score: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null,
      evidence: scores.length
        ? `average of last ${scores.length} mocks (${partnerReviewed} partner-reviewed)`
        : "no completed mocks yet",
    });
  }

  const available = components.filter((c) => c.score !== null);
  const totalWeight = available.reduce((s, c) => s + c.weight, 0);
  const score = totalWeight ? available.reduce((s, c) => s + (c.score as number) * c.weight, 0) / totalWeight : 0;
  const coverage = totalWeight / components.reduce((s, c) => s + c.weight, 0);
  const confidence = coverage >= 0.85 ? "high" : coverage >= 0.5 ? "medium" : "low";

  return {
    trackId,
    title: track?.title ?? trackId,
    score: round(score),
    confidence,
    components: components.map((c) => ({ ...c, score: c.score === null ? null : round(c.score) })),
    nextAction: nextActionFor(components),
  };
}

function nextActionFor(components: ReadinessComponent[]): string {
  const missing = components.find((c) => c.score === null);
  if (missing?.key === "mocks") return "Run a timed mock interview and ask your partner to review it.";
  if (missing?.key === "assessment") return "Take a topic assessment to measure understanding.";
  if (missing?.key === "retention") return "Complete your scheduled revisions to build retention evidence.";
  const weakest = [...components].filter((c) => c.score !== null).sort((a, b) => (a.score as number) - (b.score as number))[0];
  switch (weakest?.key) {
    case "completion": return "Work through the next unlocked topic on the roadmap.";
    case "mastery": return "Revisit completed topics and solve their core problems independently.";
    case "assessment": return "Retake assessments where you scored below 80%.";
    case "independence": return "Re-solve hinted problems without help.";
    case "retention": return "Prioritise overdue revisions before new material.";
    case "mocks": return "Schedule another mock and focus on the lowest rubric criterion.";
    default: return "Keep going — consistency compounds.";
  }
}

export function computeReadiness(input: ReadinessInput) {
  const areas = input.tracks.map((t) => computeAreaReadiness(input, t.id));
  const weightSum = areas.reduce((s, a) => s + (AREA_WEIGHTS[a.trackId] ?? 5), 0);
  const overall = Math.round(areas.reduce((s, a) => s + a.score * (AREA_WEIGHTS[a.trackId] ?? 5), 0) / weightSum);
  const sorted = [...areas].sort((a, b) => b.score - a.score);
  return {
    overall,
    areas,
    strengths: sorted.filter((a) => a.score >= 50).slice(0, 2),
    weaknesses: [...sorted].reverse().slice(0, 3),
    band: overall >= 80 ? "Strong evidence" : overall >= 60 ? "Building well" : overall >= 35 ? "Developing" : "Getting started",
  };
}
