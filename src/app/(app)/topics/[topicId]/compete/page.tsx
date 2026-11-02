import { notFound } from "next/navigation";
import { Crown } from "lucide-react";
import { getTopicContext } from "@/lib/data/topic";
import { getTopicStandings } from "@/lib/data/progress";
import { compareStanding, topicLeader } from "@/lib/leaders";
import { CharacterSvg } from "@/components/characters/character-svg";
import { Card, CardTitle, EmptyState, ProgressBar, StateBadge, cn } from "@/components/ui/primitives";
import { pct } from "@/lib/format";

export default async function CompetePage({ params }: PageProps<"/topics/[topicId]/compete">) {
  const { topicId } = await params;
  const t = await getTopicContext(topicId);
  if (!t) notFound();
  const standings = (await getTopicStandings(topicId)).sort(compareStanding);
  const leader = topicLeader(standings);
  const people = new Map(t.ctx.members.map((m) => [m.id, m]));
  const req = t.topic.completion_requirements;
  const coreNeed = req.coreSolvedPct && t.coreTotal ? Math.ceil((req.coreSolvedPct / 100) * t.coreTotal) : 0;
  const remaining = [
    !t.mine?.notes_read_at && "Read the notes",
    req.quizPct !== undefined && (t.mine?.quiz_best_pct ?? 0) < req.quizPct && `Score ${req.quizPct}% on the assessment`,
    coreNeed > t.coreSolved && `Solve ${coreNeed - t.coreSolved} more core problem${coreNeed - t.coreSolved > 1 ? "s" : ""}`,
    req.checklist && t.topic.checklist.length > t.checked.size && `Finish ${t.topic.checklist.length - t.checked.size} checklist step(s)`,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-5">
      {!t.ctx.partner && <EmptyState title="Invite your partner to compete">Topic battles need two players.</EmptyState>}
      <div className="grid gap-5 md:grid-cols-2">
        {standings.map((s, i) => {
          const p = people.get(s.user_id);
          const isLeader = leader === s.user_id;
          return (
            <Card key={s.user_id} className={cn(isLeader && "border-butter-300 shadow-lift ring-2 ring-butter-100 dark:ring-butter-700/30")}>
              <div className="flex items-center gap-4">
                <div className="relative">
                  {isLeader && <Crown className="absolute -top-4 left-1/2 size-7 -translate-x-1/2 fill-butter-300 text-butter-500" aria-label="Topic leader" />}
                  <CharacterSvg id={p?.avatar_id} size={78} mood={isLeader ? "cheer" : "idle"} accessory={p?.cosmetics?.accessory} />
                </div>
                <div>
                  <p className="text-xs font-bold text-muted">#{i + 1}{isLeader ? " · Topic leader" : leader === null && standings.length > 1 ? " · tied" : ""}</p>
                  <p className="font-display text-title-3 font-semibold">{s.user_id === t.ctx.me.id ? "You" : p?.display_name}</p>
                  <StateBadge state={s.state} />
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-xl bg-surface-2 p-2"><dt className="text-xs text-muted">XP</dt><dd className="font-bold">{s.xp}</dd></div>
                <div className="rounded-xl bg-surface-2 p-2"><dt className="text-xs text-muted">Attempted</dt><dd className="font-bold">{s.attempted}</dd></div>
                <div className="rounded-xl bg-surface-2 p-2"><dt className="text-xs text-muted">Solved</dt><dd className="font-bold">{s.solved}</dd></div>
                <div className="rounded-xl bg-surface-2 p-2"><dt className="text-xs text-muted">Solo rate</dt><dd className="font-bold">{s.solved >= 3 ? `${pct(s.independent_solved, s.solved)}%` : "—"}</dd></div>
                <div className="rounded-xl bg-surface-2 p-2"><dt className="text-xs text-muted">Quiz best</dt><dd className="font-bold">{s.quiz_best_pct ?? "—"}{s.quiz_best_pct !== null ? "%" : ""}</dd></div>
                <div className="rounded-xl bg-surface-2 p-2"><dt className="text-xs text-muted">Mastery</dt><dd className="font-bold">{s.mastery_score}</dd></div>
              </dl>
              {s.core_total > 0 && <ProgressBar value={s.solved} max={s.core_total} tone="mint" size="sm" className="mt-3" label="Core problems" />}
            </Card>
          );
        })}
      </div>
      <Card>
        <CardTitle>How the topic leader is decided</CardTitle>
        <p className="text-sm text-ink-soft">
          By demonstrated learning first — learning state, then mastery score, then independent solves — and only then XP.
          The independent-solve rate shows once you&apos;ve solved at least three problems here.
        </p>
        {remaining.length > 0 && (
          <>
            <p className="mt-4 font-bold">Your remaining milestones</p>
            <ul className="mt-1 list-disc pl-5 text-sm text-ink-soft">{remaining.map((r) => <li key={r}>{r}</li>)}</ul>
          </>
        )}
      </Card>
    </div>
  );
}
