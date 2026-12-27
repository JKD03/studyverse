import { PlanView } from "@/components/roadmap/plan-view";
import { RoadmapTabs } from "@/components/roadmap/roadmap-tabs";
import { PageHeader } from "@/components/ui/primitives";
import { nowMs } from "@/lib/clock";
import { planPosition, planSubtitle } from "@/lib/plan-dates";
import { NO_PROGRESS, buildPlan, buildSheet } from "@/lib/roadmap";
import { assertFixturesEnabled, FixtureShell } from "../fixture-shell";
import { samplePeople, samplePlan, sampleProgress, sampleStudy } from "../roadmap-sample";

export const metadata = { title: "Roadmap (test fixture)", robots: { index: false } };

/** The 12-week plan with sample progress. `?state=new` is someone on their own who hasn't started. */
export default async function FixtureRoadmap({ searchParams }: PageProps<"/e2e/roadmap">) {
  await assertFixturesEnabled();
  const fresh = (await searchParams).state === "new";
  const today = new Date(nowMs()).toISOString().slice(0, 10);
  const plan = samplePlan(today);
  const mine = fresh ? NO_PROGRESS : sampleProgress.me;
  const study = sampleStudy(today);
  return (
    <FixtureShell>
      <PageHeader title="Your SDE-2 roadmap" subtitle={planSubtitle(fresh ? null : plan.start)} actions={<RoadmapTabs active="/roadmap" />} />
      <PlanView today={today} start={fresh ? null : plan.start} position={fresh ? planPosition(null, today) : plan.me} weeks={buildPlan(mine, buildSheet(mine))}
        me={samplePeople.me} partner={fresh ? null : { ...samplePeople.partner, position: plan.partner }}
        study={fresh ? { ...study, minutes: study.minutes.map(() => 0), partner: null } : study} />
    </FixtureShell>
  );
}
