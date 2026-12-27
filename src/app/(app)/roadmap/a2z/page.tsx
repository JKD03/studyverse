import { RoadmapTabs } from "@/components/roadmap/roadmap-tabs";
import { A2ZSheet } from "@/components/roadmap/sheet-view";
import { PageHeader } from "@/components/ui/primitives";
import { getRoadmapProgress, person, planWeeksFor } from "@/lib/data/roadmap";
import { getGroupContext } from "@/lib/data/session";
import { nowMs } from "@/lib/clock";
import { buildSheet, sectionOrder, startingSection } from "@/lib/roadmap";

export const metadata = { title: "Striver’s A2Z sheet" };

export default async function A2ZPage({ searchParams }: PageProps<"/roadmap/a2z">) {
  const [ctx, progress, sp] = await Promise.all([getGroupContext(), getRoadmapProgress(), searchParams]);
  const sheet = buildSheet(progress(ctx.me.id));
  const order = sectionOrder(planWeeksFor(ctx, nowMs()).me.week);
  const initial = sheet.sections.find((s) => s.id === sp.section)?.id ?? startingSection(sheet, order);

  // Remount only for a different ?section= link: finishing a section must not whisk you to another one.
  return (
    <>
      <PageHeader title="Striver’s A2Z sheet" subtitle="Solve the set number of easy, medium and hard problems to complete a section. Everything else is bonus."
        actions={<RoadmapTabs active="/roadmap/a2z" />} />
      <A2ZSheet key={String(sp.section ?? "")} sheet={sheet} me={person(ctx.me)} initial={initial} order={order}
        partner={ctx.partner && { ...person(ctx.partner), got: buildSheet(progress(ctx.partner.id)).got }} />
    </>
  );
}
