import { notFound } from "next/navigation";
import { getTopicContext } from "@/lib/data/topic";
import { Badge, Card, EmptyState, ProgressBar } from "@/components/ui/primitives";
import { nowMs } from "@/lib/clock";
import { PracticeRow } from "./practice-row";

const SET_LABEL: Record<string, string> = {
  foundation: "Foundation", core: "Core interview problems", pattern: "Pattern recognition", advanced: "Advanced",
  timed: "Timed interview practice", revision: "Must-revise classics", extension: "Optional extension",
};
const SET_ORDER = ["foundation", "core", "pattern", "timed", "advanced", "revision", "extension"];

export default async function PracticePage({ params }: PageProps<"/topics/[topicId]/practice">) {
  const { topicId } = await params;
  const t = await getTopicContext(topicId);
  if (!t) notFound();
  if (!t.links.length) {
    return <EmptyState title="No coding problems in this topic">This topic is practised through its checklist, assessment and mock interviews.</EmptyState>;
  }
  // A review that's due counts when you log from here, exactly as on the problem's own page.
  const dueBy = nowMs() + 12 * 3600_000;
  const dueRevision = new Map(t.revisions.filter((r) => r.problem_id && new Date(r.due_at).getTime() <= dueBy).map((r) => [r.problem_id!, r.id]));
  const groups = SET_ORDER.map((set) => ({ set, links: t.links.filter((l) => l.problem_set === set) })).filter((g) => g.links.length);

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-bold">{t.coreSolved}/{t.coreTotal} core problems solved · {t.coreIndependent} independently</p>
            <p className="text-sm text-muted">Solve it on the linked site, then hover “Log attempt” to log it in one click. Open a problem to log time, confidence and notes.</p>
          </div>
          <div className="w-56"><ProgressBar value={t.coreSolved} max={t.coreTotal} tone="mint" label="Core problems solved" /></div>
        </div>
      </Card>
      {groups.map(({ set, links }) => (
        <Card key={set}>
          <h2 className="mb-3 flex items-center gap-2 font-display text-title-3 font-semibold">{SET_LABEL[set]} <Badge>{links.length}</Badge></h2>
          <ul className="divide-y divide-line">
            {links.map((l) => {
              const p = t.cur.problemById.get(l.problem_id)!;
              const latest = t.latestByProblem.get(p.id);
              return (
                <PracticeRow key={p.id} p={p} latest={latest} solved={t.solved.has(p.id)} independent={t.independent.has(p.id)}
                  revisionId={dueRevision.get(p.id) ?? null} />
              );
            })}
          </ul>
        </Card>
      ))}
    </div>
  );
}
