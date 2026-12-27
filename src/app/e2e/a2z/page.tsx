import { RoadmapTabs } from "@/components/roadmap/roadmap-tabs";
import { A2ZSheet } from "@/components/roadmap/sheet-view";
import { PageHeader } from "@/components/ui/primitives";
import { buildSheet, sectionOrder, startingSection } from "@/lib/roadmap";
import { assertFixturesEnabled, FixtureShell } from "../fixture-shell";
import { samplePeople, sampleProgress } from "../roadmap-sample";

export const metadata = { title: "A2Z sheet (test fixture)", robots: { index: false } };

/** Striver's sheet with sample progress; logging needs a signed-in session, so only the UI is exercised here. */
export default async function FixtureA2Z({ searchParams }: PageProps<"/e2e/a2z">) {
  await assertFixturesEnabled();
  const { section } = await searchParams;
  const sheet = buildSheet(sampleProgress.me);
  const order = sectionOrder(3);
  const initial = sheet.sections.find((s) => s.id === section)?.id ?? startingSection(sheet, order);
  return (
    <FixtureShell>
      <PageHeader title="Striver’s A2Z sheet" subtitle="Solve the set number of easy, medium and hard problems to complete a section. Everything else is bonus."
        actions={<RoadmapTabs active="/roadmap/a2z" />} />
      <A2ZSheet key={String(section ?? "")} sheet={sheet} me={samplePeople.me} partner={{ ...samplePeople.partner, got: buildSheet(sampleProgress.partner).got }} initial={initial} order={order} />
    </FixtureShell>
  );
}
