import { PlanView } from "@/components/roadmap/plan-view";
import { RoadmapTabs } from "@/components/roadmap/roadmap-tabs";
import { PageHeader } from "@/components/ui/primitives";
import { getRoadmapProgress, getStudyWeek, person, planStart, planWeeksFor } from "@/lib/data/roadmap";
import { getGroupContext } from "@/lib/data/session";
import { nowMs } from "@/lib/clock";
import { localDay } from "@/lib/format";
import { planSubtitle } from "@/lib/plan-dates";
import { buildPlan, buildSheet } from "@/lib/roadmap";

export const metadata = { title: "Roadmap" };

export default async function RoadmapPage() {
  const ctx = await getGroupContext();
  const now = nowMs();
  const [progress, study] = await Promise.all([getRoadmapProgress(), getStudyWeek(ctx, now)]);
  const mine = progress(ctx.me.id);
  const start = planStart(ctx.me);
  const position = planWeeksFor(ctx, now);

  return (
    <>
      <PageHeader title="Your SDE-2 roadmap" subtitle={planSubtitle(start)} actions={<RoadmapTabs active="/roadmap" />} />
      <PlanView today={localDay(new Date(now), ctx.me.timezone)} start={start} position={position.me} weeks={buildPlan(mine, buildSheet(mine))}
        me={person(ctx.me)} partner={ctx.partner && position.partner ? { ...person(ctx.partner), position: position.partner } : null} study={study} />
    </>
  );
}
