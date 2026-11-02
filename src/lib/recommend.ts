/**
 * Explainable next steps after an assessment. Pure: callers pass this attempt's per-topic results
 * and the learner's history; every recommendation lists the results that caused it.
 */
export interface TopicSignal {
  topicId: string;
  title: string;
  /** This attempt. */
  correct: number;
  graded: number;
  /** All graded answers on this topic before this attempt. */
  historyCorrect: number;
  historyGraded: number;
  hardCorrect: number;
  hardGraded: number;
  hasProblems: boolean;
  prereqs: { id: string; title: string; accuracy: number | null; completed: boolean }[];
}

export interface Recommendation {
  kind: "prerequisite" | "review" | "retry" | "practice" | "harder" | "mastery";
  title: string;
  href: string;
  because: string[];
  priority: number;
}

const pct = (c: number, g: number) => (g ? Math.round((c * 100) / g) : 0);

export function recommend(signals: TopicSignal[], missedCount: number, dueSoonDays: number | null): Recommendation[] {
  const out: Recommendation[] = [];
  for (const s of signals) {
    if (!s.graded) continue;
    const now = pct(s.correct, s.graded);
    const overallGraded = s.historyGraded + s.graded;
    const overall = pct(s.historyCorrect + s.correct, overallGraded);
    const scoreLine = `${s.correct}/${s.graded} (${now}%) on ${s.title} in this test`;
    const historyLine = s.historyGraded >= 3 ? `${overall}% across ${overallGraded} answers on ${s.title} so far` : null;

    if (now < 60) {
      // Weak here and a prerequisite is also weak or unfinished: go back a step first.
      const weakPrereq = s.prereqs.find((p) => !p.completed || (p.accuracy !== null && p.accuracy < 60));
      if (weakPrereq) {
        out.push({
          kind: "prerequisite", priority: 0, title: `Go back to ${weakPrereq.title}`, href: `/topics/${weakPrereq.id}`,
          because: [scoreLine, weakPrereq.accuracy !== null ? `${weakPrereq.accuracy}% on ${weakPrereq.title}, which ${s.title} builds on`
            : `${weakPrereq.title} isn't complete yet, and ${s.title} builds on it`],
        });
      } else {
        out.push({
          kind: "review", priority: 1, title: `Re-read the ${s.title} notes`, href: `/topics/${s.topicId}/read`,
          because: [scoreLine, ...(historyLine ? [historyLine] : [])],
        });
      }
    } else if (now < 80) {
      out.push(s.hasProblems
        ? { kind: "practice", priority: 2, title: `Solve another ${s.title} problem`, href: `/topics/${s.topicId}/practice`,
            because: [scoreLine, "Close to solid: one more problem of the same pattern usually closes the gap"] }
        : { kind: "retry", priority: 2, title: `Take another ${s.title} test`, href: `/topics/${s.topicId}/test`,
            because: [scoreLine, "A new set of questions will show whether it has stuck"] });
    } else {
      const hardOk = s.hardGraded > 0 && s.hardCorrect / s.hardGraded >= 0.67;
      // One good score isn't mastery: ask for evidence across attempts before suggesting the mastery test.
      if (overallGraded >= 15 && overall >= 80) {
        out.push({ kind: "mastery", priority: 4, title: `Try the ${s.title} mastery test`, href: `/topics/${s.topicId}/test`,
          because: [scoreLine, `${overall}% across ${overallGraded} answers`] });
      } else {
        out.push(s.hasProblems && hardOk
          ? { kind: "harder", priority: 3, title: `Attempt a hard ${s.title} problem`, href: `/topics/${s.topicId}/practice`,
              because: [scoreLine, `${s.hardCorrect}/${s.hardGraded} hard questions right`] }
          : { kind: "retry", priority: 3, title: `Confirm it with another ${s.title} test later`, href: `/topics/${s.topicId}/test`,
              because: [scoreLine, `Only ${overallGraded} answers so far: one strong result isn't mastery yet`] });
      }
    }
  }
  if (missedCount > 0) {
    out.push({
      kind: "retry", priority: 1.5, title: `Re-attempt ${missedCount === 1 ? "the question" : `the ${missedCount} questions`} you missed`, href: "/assess",
      because: [`${missedCount} missed ${missedCount === 1 ? "question is" : "questions are"} now in your revision queue`,
        dueSoonDays !== null ? `First review in ${dueSoonDays} day${dueSoonDays === 1 ? "" : "s"}: spacing it out helps it stick` : "They come back on a spaced schedule"],
    });
  }
  return out.sort((a, b) => a.priority - b.priority).slice(0, 4);
}
