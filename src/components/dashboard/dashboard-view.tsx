import { PrankPicker } from "@/components/competition/pranks";
import { Battle } from "@/components/competition/battle";
import { PerformanceChart } from "@/components/competition/performance-chart";
import { ActivityHeatmap } from "@/components/competition/heatmap";
import { SkillsRadar } from "@/components/competition/skills-radar";
import { HEATMAP_WEEKS } from "@/lib/competition-view";
import { cn } from "@/components/ui/primitives";
import { AchievementsPanel, ContinueLearning, DailyGoals, Greeting, PartnerPanel, QuickActions, QuickStats, RevisionPanel } from "./panels";
import type { DashboardData } from "./types";

/**
 * Hierarchy: greeting → the battle (strongest emphasis) → performance → stats → goals and the next
 * lesson → shortcuts. Secondary insights live in a right rail on wide screens (21:9 included) and
 * flow below the main column everywhere else. Layout follows the dashboard's own width (container
 * queries), not the viewport, so the sidebar state never breaks it.
 */
export function DashboardView({ d }: { d: DashboardData }) {
  const show = (w: DashboardData["hidden"][number]) => !d.hidden.includes(w);
  const players = d.competition.players;
  return (
    <div data-layout="wide" className="@container/dash">
      <div className="grid gap-6 @[1500px]/dash:grid-cols-[minmax(0,1fr)_clamp(360px,27cqw,640px)] @[1500px]/dash:items-start">
        <div className="@container/main min-w-0 space-y-6">
          <Greeting d={d} />
          {/* On very wide centre columns (21:9) the battle and its trend sit side by side. */}
          <div className="grid gap-6 @[1400px]/main:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @[1400px]/main:items-start">
            <Battle data={d.competition} defaultPeriod={d.defaultPeriod} />
            <PerformanceChart players={players} />
          </div>
          {players[1] && players[0].week.points > players[1].week.points && <PrankPicker partner={players[1].name} />}
          <QuickStats d={d} />
          <div className="@container/pair">
            <div className="grid gap-5 @2xl/pair:grid-cols-2">
              <DailyGoals d={d} />
              <ContinueLearning d={d} />
            </div>
          </div>
          <QuickActions d={d} />
        </div>

        <aside aria-label="Insights" className="@container/rail min-w-0 @[1500px]/dash:sticky @[1500px]/dash:top-20">
          <div className="grid gap-5 @[560px]/rail:grid-cols-2">
            {show("revision") && <RevisionPanel d={d} />}
            {show("partner") && <PartnerPanel d={d} />}
            {show("heatmap") && <div className={cn("min-w-0", "@[560px]/rail:col-span-2")}><ActivityHeatmap players={players} weeks={HEATMAP_WEEKS} /></div>}
            {show("skills") && <SkillsRadar players={players} tracks={d.competition.tracks} />}
            {show("achievements") && <AchievementsPanel d={d} />}
          </div>
        </aside>
      </div>
    </div>
  );
}
