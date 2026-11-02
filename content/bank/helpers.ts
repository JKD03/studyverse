import type { QuizQuestion } from "../types";

/**
 * Compact authoring helpers for the question bank. Each takes the essentials positionally and
 * optional extras (context, hints, concepts, notes, minutes) last.
 */
type Diff = "E" | "M" | "H";
type Extra = Partial<Pick<QuizQuestion, "context" | "hints" | "concepts" | "notes" | "minutes" | "related" | "source" | "kind">>;
const D = { E: "easy", M: "medium", H: "hard" } as const;

/** Single choice. `notes` (in extra) explain each option. */
export const mc = (d: Diff, q: string, options: string[], answer: number, why: string, extra: Extra = {}): QuizQuestion =>
  ({ type: "single", difficulty: D[d], q, options, answer, why, ...extra });

/** Multiple select: every correct option and nothing else. */
export const ms = (d: Diff, q: string, options: string[], answer: number[], why: string, extra: Extra = {}): QuizQuestion =>
  ({ type: "multi", difficulty: D[d], q, options, answer, why, minutes: 1.5, ...extra });

/** Numeric answer with optional tolerance. */
export const num = (d: Diff, q: string, value: number, why: string, extra: Extra & { tolerance?: number } = {}): QuizQuestion => {
  const { tolerance, ...rest } = extra;
  return { type: "numeric", difficulty: D[d], q, answer: { value, tolerance }, why, minutes: 2, ...rest };
};

/** Short text answer; any accepted spelling scores. */
export const txt = (d: Diff, q: string, accept: string[], why: string, extra: Extra = {}): QuizQuestion =>
  ({ type: "text", difficulty: D[d], q, answer: accept, why, minutes: 1.5, ...extra });

/** Put the steps in order. Write `steps` in the correct order; they are shuffled for display. */
export const ord = (d: Diff, q: string, steps: string[], why: string, extra: Extra = {}): QuizQuestion =>
  ({ type: "order", difficulty: D[d], q, options: steps, why, minutes: 2, ...extra });

/** Open answer (design, explanation, behavioural, code/SQL to write): self-reviewed against the rubric. */
export const open = (d: Diff, q: string, rubric: string[], model: string, extra: Extra = {}): QuizQuestion =>
  ({ type: "open", difficulty: D[d], q, rubric, model, why: model, minutes: 10, ...extra });
