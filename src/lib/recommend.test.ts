import { describe, expect, it } from "vitest";
import { recommend, type TopicSignal } from "./recommend";

const base: TopicSignal = {
  topicId: "graphs", title: "Graphs", correct: 0, graded: 0, historyCorrect: 0, historyGraded: 0,
  hardCorrect: 0, hardGraded: 0, hasProblems: true, prereqs: [],
};

describe("recommend", () => {
  it("sends a weak learner back to an unfinished prerequisite and says why", () => {
    const [r] = recommend([{ ...base, correct: 1, graded: 5, prereqs: [{ id: "bfs", title: "BFS", accuracy: 40, completed: false }] }], 0, null);
    expect(r).toMatchObject({ kind: "prerequisite", href: "/topics/bfs" });
    expect(r.because.join(" ")).toContain("1/5 (20%) on Graphs");
    expect(r.because.join(" ")).toContain("40% on BFS");
  });

  it("suggests re-reading when the prerequisites are solid", () => {
    const [r] = recommend([{ ...base, correct: 2, graded: 5, prereqs: [{ id: "bfs", title: "BFS", accuracy: 90, completed: true }] }], 0, null);
    expect(r.kind).toBe("review");
  });

  it("never treats one strong result as mastery", () => {
    const [r] = recommend([{ ...base, correct: 10, graded: 10 }], 0, null);
    expect(r.kind).not.toBe("mastery");
    const [m] = recommend([{ ...base, correct: 10, graded: 10, historyCorrect: 9, historyGraded: 10 }], 0, null);
    expect(m.kind).toBe("mastery");
  });

  it("points strong problem-solvers at a harder problem", () => {
    const [r] = recommend([{ ...base, correct: 9, graded: 10, hardCorrect: 3, hardGraded: 3 }], 0, null);
    expect(r).toMatchObject({ kind: "harder", href: "/topics/graphs/practice" });
  });

  it("brings missed questions back through the revision queue", () => {
    const rs = recommend([{ ...base, correct: 7, graded: 10 }], 3, 1);
    const miss = rs.find((r) => r.title.includes("3 questions"));
    expect(miss?.because.join(" ")).toContain("First review in 1 day");
  });
});
