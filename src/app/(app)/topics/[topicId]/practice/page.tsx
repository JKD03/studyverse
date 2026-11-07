import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { getTopicContext } from "@/lib/data/topic";
import { Badge, Card, DifficultyBadge, EmptyState, ProgressBar } from "@/components/ui/primitives";
import { AttemptStatus } from "@/components/attempt-status";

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
  const groups = SET_ORDER.map((set) => ({ set, links: t.links.filter((l) => l.problem_set === set) })).filter((g) => g.links.length);

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-bold">{t.coreSolved}/{t.coreTotal} core problems solved · {t.coreIndependent} independently</p>
            <p className="text-sm text-muted">Problems open on LeetCode. Come back and log each attempt honestly — hints and peeking are tracked separately.</p>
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
                <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <Link href={`/problems/${p.id}`} className="font-bold hover:text-primary-500">{p.title}</Link>
                    <p className="text-xs text-muted">{p.pattern} · ~{p.estimated_minutes} min</p>
                  </div>
                  <DifficultyBadge difficulty={p.difficulty} />
                  <AttemptStatus latest={latest} independent={t.independent.has(p.id)} solved={t.solved.has(p.id)} />
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-bold text-secondary-500 hover:underline">
                    LeetCode <ExternalLink className="size-3.5" />
                  </a>
                  <Link href={`/problems/${p.id}`} className="rounded-full bg-surface-2 px-3 py-1 text-sm font-bold hover:bg-primary-100">Log attempt</Link>
                </li>
              );
            })}
          </ul>
        </Card>
      ))}
    </div>
  );
}
