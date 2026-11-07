import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { getGroupContext, db } from "@/lib/data/session";
import { getCurriculum } from "@/lib/data/curriculum";
import { MOCK_TITLE, RUBRICS } from "@/lib/mock";
import { Badge, Card, CardTitle, DifficultyBadge, PageHeader } from "@/components/ui/primitives";
import { shortDate } from "@/lib/format";
import { MockRunner, RubricForm } from "./mock-forms";
import type { MockInterview } from "@/lib/types";

export const metadata = { title: "Mock interview" };

export default async function MockPage({ params }: PageProps<"/mock-interview/[mockId]">) {
  const { mockId } = await params;
  const ctx = await getGroupContext();
  const supabase = await db();
  const { data } = await supabase.from("mock_interviews").select("*").eq("id", mockId).maybeSingle();
  if (!data) notFound();
  const m = data as MockInterview;
  const cur = await getCurriculum();
  const isMine = m.user_id === ctx.me.id;
  const owner = ctx.members.find((p) => p.id === m.user_id);
  const rubric = RUBRICS[m.kind];

  const Material = (
    <Card>
      <CardTitle>{m.kind === "dsa" ? "Problems" : m.kind === "behavioral" ? "Questions" : "Prompt"}</CardTitle>
      {m.kind === "dsa" ? (
        <ol className="space-y-3">
          {m.problem_ids.map((id, i) => {
            const p = cur.problemById.get(id);
            return (
              <li key={id} className="flex flex-wrap items-center gap-3 rounded-xl border border-line p-3">
                <span className="font-bold">{i + 1}. {p?.title ?? id}</span>
                {p && <DifficultyBadge difficulty={p.difficulty} />}
                <a href={p?.url ?? `https://leetcode.com/problems/${id}/`} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-1 text-sm font-bold text-secondary-500">Open <ExternalLink className="size-3.5" /></a>
              </li>
            );
          })}
        </ol>
      ) : (
        <ol className="list-decimal space-y-2 pl-5 text-ink-soft">{m.prompts.map((p) => <li key={p} className="font-semibold text-ink">{p}</li>)}</ol>
      )}
    </Card>
  );

  return (
    <>
      <p className="mb-2 text-sm"><Link href="/mock-interview" className="font-bold text-secondary-500">← Mock interviews</Link></p>
      <PageHeader eyebrow={isMine ? "Your mock" : `${owner?.display_name}'s mock`} title={MOCK_TITLE[m.kind]}
        subtitle={`${m.time_limit_minutes}-minute limit · started ${shortDate(m.started_at)}`} />
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-5">
          {Material}
          {m.status === "completed" && (
            <Card>
              <CardTitle>Results</CardTitle>
              <div className="flex flex-wrap gap-2">
                <Badge tone="secondary">Self-assessed {m.score_pct}%</Badge>
                {m.partner_score_pct !== null && <Badge tone="mint">Partner-reviewed {m.partner_score_pct}%</Badge>}
                {m.duration_minutes !== null && <Badge>{m.duration_minutes} min</Badge>}
                {m.kind === "dsa" && m.solved_count !== null && <Badge>{m.solved_count}/{m.problem_ids.length} solved</Badge>}
              </div>
              <table className="mt-4 w-full text-sm">
                <thead className="text-left text-xs text-muted"><tr><th className="py-1">Criterion</th><th>Self</th><th>Partner</th></tr></thead>
                <tbody>
                  {rubric.map((c) => (
                    <tr key={c.key} className="border-t border-line"><td className="py-2 font-bold">{c.label}</td><td>{m.rubric?.[c.key] ?? "—"}</td><td>{m.partner_rubric?.[c.key] ?? "—"}</td></tr>
                  ))}
                </tbody>
              </table>
              {m.notes && <p className="mt-4 whitespace-pre-wrap rounded-xl bg-surface-2 p-3 text-sm text-ink-soft"><strong className="text-ink">Notes: </strong>{m.notes}</p>}
              {m.partner_feedback && <p className="mt-3 whitespace-pre-wrap rounded-xl bg-secondary-50 p-3 text-sm text-ink-soft dark:bg-secondary-700/15"><strong className="text-ink">Partner feedback: </strong>{m.partner_feedback}</p>}
            </Card>
          )}
        </div>
        <div>
          {isMine && m.status === "in_progress" && <MockRunner mock={{ id: m.id, kind: m.kind, startedAt: m.started_at, limit: m.time_limit_minutes, problemCount: m.problem_ids.length }} rubric={rubric} />}
          {!isMine && m.status === "completed" && !m.reviewer_id && (
            <Card><CardTitle>Review this mock</CardTitle><RubricForm mode="review" mockId={m.id} rubric={rubric} /></Card>
          )}
          {isMine && m.status === "completed" && !m.reviewer_id && ctx.partner && (
            <Card><p className="text-sm text-ink-soft">Ask {ctx.partner.display_name} to review this mock from their Mock interviews page — partner scores carry more weight in your readiness report.</p></Card>
          )}
          {m.status === "abandoned" && <Card><p className="text-sm text-muted">This mock was abandoned (left running for more than 3 hours).</p></Card>}
        </div>
      </div>
    </>
  );
}
