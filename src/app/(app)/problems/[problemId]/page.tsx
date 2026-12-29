import { nowMs } from "@/lib/clock";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, Lightbulb } from "lucide-react";
import { getCurriculum } from "@/lib/data/curriculum";
import { db, getGroupContext } from "@/lib/data/session";
import { getAttempts } from "@/lib/data/progress";
import { Badge, Card, CardTitle, DifficultyBadge, buttonClass } from "@/components/ui/primitives";
import { AttemptStatus } from "@/components/attempt-status";
import { NotesPanel } from "@/components/notes-panel";
import { platformLabel, shortDate } from "@/lib/format";
import { UnmarkButton } from "../../topics/[topicId]/practice/quick-log";
import { AttemptForm } from "./attempt-form";
import { HintReveal } from "./hint-reveal";
import type { RevisionItem, UserNote } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/problems/[problemId]">) {
  const { problemId } = await params;
  return { title: (await getCurriculum()).problemById.get(problemId)?.title ?? "Problem" };
}

const RESULT_LABEL = { unmarked: "Solve unmarked", solved: "Solved", solved_with_hints: "Solved with hints", partial: "Partial", failed: "Couldn't solve" } as const;

export default async function ProblemPage({ params, searchParams }: PageProps<"/problems/[problemId]">) {
  const { problemId } = await params;
  const sp = await searchParams;
  const ctx = await getGroupContext();
  const cur = await getCurriculum();
  const problem = cur.problemById.get(problemId);
  if (!problem) notFound();
  const supabase = await db();
  const [attempts, { data: rev }, { data: notes }, partnerAttempts] = await Promise.all([
    getAttempts(ctx.me.id, { problemId }),
    supabase.from("revision_queue").select("*").eq("user_id", ctx.me.id).eq("problem_id", problemId).eq("status", "pending").maybeSingle(),
    supabase.from("user_notes").select("*").eq("problem_id", problemId).order("updated_at", { ascending: false }),
    ctx.partner ? getAttempts(ctx.partner.id, { problemId, limit: 20 }) : Promise.resolve([]),
  ]);
  const revision = rev as RevisionItem | null;
  const topicId = cur.topicOfProblem[problemId];
  const topic = cur.topicById.get(topicId);
  const due = revision && new Date(revision.due_at).getTime() <= nowMs() + 12 * 3600_000;
  const solved = attempts.some((a) => a.result === "solved" || a.result === "solved_with_hints");
  const independent = attempts.some((a) => a.independent);
  const requestedRevision = typeof sp.revision === "string" && revision && sp.revision === revision.id;

  return (
    <div>
      <nav aria-label="Breadcrumb" className="mb-2 flex flex-wrap gap-1 text-sm font-bold">
        <Link href="/problems" className="text-secondary-500">Problems</Link><span className="text-muted">/</span>
        {topic && <Link href={`/topics/${topic.id}/practice`} className="text-secondary-500">{topic.title}</Link>}
      </nav>
      <header className="mb-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-title-1 font-semibold">{problem.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <DifficultyBadge difficulty={problem.difficulty} />
            <Badge tone="secondary">{problem.pattern}</Badge>
            <Badge>~{problem.estimated_minutes} min</Badge>
            <AttemptStatus latest={attempts[0]} solved={solved} independent={independent} />
            {solved && <UnmarkButton problemId={problemId} />}
          </div>
        </div>
        <a href={problem.url} target="_blank" rel="noopener noreferrer" className={buttonClass("primary", "lg")}>
          {problem.platform === "dsamaster" ? "Related LeetCode problem" : `Open on ${platformLabel(problem.platform)}`} <ExternalLink className="size-4" />
        </a>
      </header>

      {revision && (
        <div className={`tile mb-5 rounded-2xl px-4 py-3.5 text-sm ${due ? "tone-butter text-butter-700 dark:text-butter-100" : "text-ink-soft"}`}>
          {due ? <><strong>Revision due{requestedRevision ? "" : ""}.</strong> Logging an attempt now counts as this review — solve it independently to extend the interval and earn revision XP.</>
            : <>Next spaced review: <strong>{shortDate(revision.due_at)}</strong>. Attempts before then are practice and won&apos;t complete the review.</>}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-5">
          <Card>
            <CardTitle>Log an attempt</CardTitle>
            <AttemptForm problemId={problemId} revisionId={due && revision ? revision.id : null} defaultMinutes={problem.estimated_minutes} />
          </Card>
          <Card>
            <CardTitle>Your attempt history</CardTitle>
            {attempts.length === 0 ? <p className="text-sm text-muted">No attempts yet. Read the problem on {platformLabel(problem.platform)}, try it, then log how it went.</p> : (
              <ul className="divide-y divide-line">
                {attempts.map((a) => (
                  <li key={a.id} className="py-3 text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold">{RESULT_LABEL[a.result]}</span>
                      {a.independent && <Badge tone="mint">independent</Badge>}
                      {a.hints_used > 0 && <Badge tone="butter">{a.hints_used} hint{a.hints_used > 1 ? "s" : ""}</Badge>}
                      {a.viewed_solution && <Badge tone="coral">viewed solution</Badge>}
                      {a.is_revision && <Badge tone="secondary">revision</Badge>}
                      <span className="ml-auto text-xs text-muted">{shortDate(a.attempted_at)}{a.duration_minutes !== null ? ` · ${a.duration_minutes} min` : ""}{a.confidence ? ` · confidence ${a.confidence}/5` : ""}</span>
                    </div>
                    {a.notes && <p className="mt-1.5 whitespace-pre-wrap text-ink-soft">{a.notes}</p>}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
        <div className="space-y-5">
          {problem.hint && (
            <Card>
              <CardTitle icon={<Lightbulb className="size-5" />}>Hint</CardTitle>
              <HintReveal hint={problem.hint} />
              <p className="mt-2 text-xs text-muted">Original Studyverse hint. If you use it, log the attempt as “with hints”.</p>
            </Card>
          )}
          {ctx.partner && (
            <Card>
              <CardTitle>{ctx.partner.display_name}&apos;s progress</CardTitle>
              <AttemptStatus latest={partnerAttempts[0]} solved={partnerAttempts.some((a) => a.result === "solved" || a.result === "solved_with_hints")} independent={partnerAttempts.some((a) => a.independent)} />
              <p className="mt-2 text-sm text-muted">{partnerAttempts.length} attempt{partnerAttempts.length === 1 ? "" : "s"}</p>
            </Card>
          )}
          <Card>
            <CardTitle>Notes</CardTitle>
            <NotesPanel topicId={null} problemId={problemId} notes={(notes ?? []) as UserNote[]} meId={ctx.me.id} partnerName={ctx.partner?.display_name ?? null} />
          </Card>
        </div>
      </div>
    </div>
  );
}
