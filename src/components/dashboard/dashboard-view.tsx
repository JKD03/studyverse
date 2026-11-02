import { DashboardHero } from "./hero";
import { AchievementsPanel, QuickActions, RevisionPanel, TodayPanel, TogetherPanel, TracksPanel } from "./panels";
import type { DashboardData } from "./types";

/**
 * Hero first (companion + the next action), a light row of shortcuts, then two columns: what to do
 * (today, tracks) and what's around you (revision, partner, achievements).
 */
export function DashboardView({ d }: { d: DashboardData }) {
  return (
    <div className="space-y-6">
      <DashboardHero d={d} />
      <QuickActions d={d} />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <TodayPanel d={d} />
          <TracksPanel d={d} />
        </div>
        <div className="space-y-5">
          <RevisionPanel d={d} />
          <TogetherPanel d={d} />
          <AchievementsPanel d={d} />
        </div>
      </div>
    </div>
  );
}
