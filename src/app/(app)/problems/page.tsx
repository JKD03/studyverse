import { getCurriculum } from "@/lib/data/curriculum";
import { getAttempts } from "@/lib/data/progress";
import { getGroupContext } from "@/lib/data/session";
import { PageHeader } from "@/components/ui/primitives";
import { ProblemLibrary, type ProblemRow } from "./library";

export const metadata = { title: "Problem library" };

export default async function ProblemsPage() {
  const ctx = await getGroupContext();
  const [cur, attempts] = await Promise.all([getCurriculum(), getAttempts(ctx.me.id)]);
  const status = new Map<string, ProblemRow["status"]>();
  const lastAt = new Map<string, string>();
  for (const a of [...attempts].reverse()) {
    const prev = status.get(a.problem_id);
    const next: ProblemRow["status"] = a.independent ? "solo" : a.result === "solved" || a.result === "solved_with_hints" ? (prev === "solo" ? "solo" : "helped")
      : prev === "solo" || prev === "helped" ? prev : "tried";
    status.set(a.problem_id, next);
    lastAt.set(a.problem_id, a.attempted_at);
  }
  const rows: ProblemRow[] = cur.problems.map((p) => {
    const topicId = cur.topicOfProblem[p.id];
    const topic = cur.topicById.get(topicId);
    const link = cur.problemsByTopic[topicId]?.find((l) => l.problem_id === p.id);
    return {
      id: p.id, title: p.title, difficulty: p.difficulty, pattern: p.pattern, minutes: p.estimated_minutes, url: p.url, platform: p.platform,
      topicId, topicTitle: topic?.title ?? "", trackId: topic?.track_id ?? "", set: link?.problem_set ?? "core",
      status: status.get(p.id) ?? "new", lastAttempt: lastAt.get(p.id) ?? null,
    };
  }).sort((a, b) => {
    const ta = cur.topics.findIndex((t) => t.id === a.topicId);
    const tb = cur.topics.findIndex((t) => t.id === b.topicId);
    return ta - tb;
  });

  return (
    <>
      <PageHeader eyebrow="Practice" title="Problem library"
        subtitle={`${rows.length} curated problems. Statements and submissions live on LeetCode, GeeksforGeeks, DSAMaster or takeUforward; log your attempts here (Studyverse doesn't sync with them automatically).`} />
      <ProblemLibrary rows={rows} tracks={cur.tracks.map((t) => ({ id: t.id, title: t.title }))} />
    </>
  );
}
