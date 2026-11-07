import { Crown, Flame } from "lucide-react";
import { getGroupContext } from "@/lib/data/session";
import { getLeaderboard } from "@/lib/data/progress";
import { metricLeader } from "@/lib/leaders";
import { XP_EXPLANATIONS } from "@/lib/xp";
import { db } from "@/lib/data/session";
import { CharacterSvg } from "@/components/characters/character-svg";
import { Badge, Card, CardTitle, PageHeader, cn } from "@/components/ui/primitives";
import type { LeaderboardRow } from "@/lib/types";
import { COMPETITIVE_EVENTS, isCompetitive } from "@/lib/competition";

export const metadata = { title: "Leaderboard" };

function Podium({ rows, metric, title, subtitle, meId, unit = "XP", display }: {
  rows: LeaderboardRow[]; metric: (r: LeaderboardRow) => number; title: string; subtitle: string; meId: string; unit?: string;
  display?: (r: LeaderboardRow) => string;
}) {
  const leader = metricLeader(rows, metric);
  const sorted = [...rows].sort((a, b) => metric(b) - metric(a));
  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      <p className="-mt-3 mb-4 text-xs text-muted">{subtitle}</p>
      <ol className="space-y-3">
        {sorted.map((r) => (
          <li key={r.user_id} className={cn("flex items-center gap-3 rounded-2xl border p-3", leader === r.user_id ? "border-butter-300 bg-butter-100/50 dark:bg-butter-700/15" : "border-line")}>
            <div className="relative">
              {leader === r.user_id && <Crown className="absolute -top-3 left-1/2 size-5 -translate-x-1/2 fill-butter-300 text-butter-500" aria-label="Leader" />}
              <CharacterSvg id={r.avatar_id} size={48} accessory={r.cosmetics?.accessory} mood={leader === r.user_id ? "cheer" : "idle"} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-bold">{r.user_id === meId ? "You" : r.display_name}</p>
              <p className="text-xs text-muted">Level {r.level}</p>
            </div>
            <p className="font-display text-title-3 font-semibold">{display ? display(r) : metric(r).toLocaleString()} <span className="text-xs font-sans text-muted">{unit}</span></p>
          </li>
        ))}
      </ol>
      {leader === null && rows.length > 1 && <p className="mt-3 text-center text-xs text-muted">Currently tied.</p>}
    </Card>
  );
}

export default async function LeaderboardPage() {
  const ctx = await getGroupContext();
  const board = await getLeaderboard();
  const supabase = await db();
  const { data: rules } = await supabase.from("xp_rules").select("event_type, points, description, enabled").order("points", { ascending: false });

  return (
    <>
      <PageHeader eyebrow="Together" title="Leaderboard" subtitle="Weekly standings reset every Monday (UTC). Lifetime totals never reset." />
      <div className="grid gap-5 lg:grid-cols-3">
        <Podium rows={board} metric={(r) => r.weekly_xp} title="This week" subtitle="XP earned since Monday" meId={ctx.me.id} />
        <Podium rows={board} metric={(r) => r.lifetime_xp} title="Lifetime" subtitle="All XP ever earned" meId={ctx.me.id} />
        <Podium rows={board} metric={(r) => r.topics_mastered * 1000 + r.topics_completed} title="Mastery" subtitle="Topics mastered, then completed (not XP)" meId={ctx.me.id}
          unit="" display={(r) => `★${r.topics_mastered} · ${r.topics_completed} done`} />
      </div>

      <Card className="mt-5 overflow-x-auto">
        <CardTitle>Side by side</CardTitle>
        <table className="w-full min-w-[560px] text-sm">
          <thead className="text-left text-xs font-bold text-muted">
            <tr><th className="py-2">Player</th><th>Solved</th><th>Solo solves</th><th>Topics done</th><th>Mastered</th><th>Streak</th><th>Revision streak</th></tr>
          </thead>
          <tbody>
            {board.map((r) => (
              <tr key={r.user_id} className="border-t border-line">
                <td className="py-2.5 font-bold">{r.user_id === ctx.me.id ? "You" : r.display_name}</td>
                <td>{r.solved}</td>
                <td>{r.independent_solved}{r.solved >= 3 && <span className="text-xs text-muted"> ({Math.round((r.independent_solved / r.solved) * 100)}%)</span>}</td>
                <td>{r.topics_completed}</td>
                <td>{r.topics_mastered}</td>
                <td><span className="inline-flex items-center gap-1"><Flame className="size-3.5 text-coral-500" />{r.current_streak}</span></td>
                <td>{r.revision_streak}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="mt-5 scroll-mt-24" id="scoring">
        <CardTitle>How battle points work</CardTitle>
        <p className="mb-3 max-w-3xl text-sm text-ink-soft">
          The dashboard battle counts only XP from <strong className="text-ink">solving problems, passing tests and mock interviews</strong>.
          Harder problems are worth more, each problem scores once (its first solve) and each test bonus once, because every award is a unique
          server-side event. Reading, focus time, roadmap milestones, challenges and achievement bonuses still earn XP for your level, but they
          don&apos;t move the battle. Weeks run Monday 00:00 to Sunday 23:59 UTC for both of you; all-time totals never reset.
        </p>
        <ul className="flex flex-wrap gap-1.5">
          {[...(rules ?? [])].filter((r: { event_type: string; enabled: boolean }) => r.enabled && isCompetitive(r.event_type))
            .sort((a: { event_type: string }, b: { event_type: string }) => COMPETITIVE_EVENTS.indexOf(a.event_type as never) - COMPETITIVE_EVENTS.indexOf(b.event_type as never))
            .map((r: { event_type: string; points: number; description: string }) => (
              <li key={r.event_type}><Badge tone="primary"><span title={r.description}>{r.event_type.replace(/_/g, " ")}: {r.points}</span></Badge></li>
            ))}
        </ul>
      </Card>

      <Card className="mt-5">
        <CardTitle>How XP works</CardTitle>
        <p className="mb-3 text-sm text-ink-soft">
          Every point is a validated event recorded by the database with a unique key, so the same activity can never be rewarded twice.
          Opening pages, watching videos or toggling checkboxes earns nothing by itself.
        </p>
        <ul className="mb-4 grid gap-1.5 text-sm text-ink-soft sm:grid-cols-2">
          {XP_EXPLANATIONS.map((x) => <li key={x.type}><code className="text-xs">{x.type}</code> — {x.label}</li>)}
        </ul>
        <div className="flex flex-wrap gap-1.5">
          {(rules ?? []).filter((r: { enabled: boolean; points: number }) => r.enabled && r.points > 0).map((r: { event_type: string; points: number; description: string }) => (
            <Badge key={r.event_type} tone="secondary"><span title={r.description}>{r.event_type.replace(/_/g, " ")}: {r.points}</span></Badge>
          ))}
        </div>
      </Card>
    </>
  );
}
