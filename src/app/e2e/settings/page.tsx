import { Card, CardTitle, PageHeader } from "@/components/ui/primitives";
import { assertFixturesEnabled, FixtureShell } from "../fixture-shell";
import { GlassPicker } from "@/app/(app)/settings/glass-picker";
import { ThemeFixture } from "./theme-fixture";

export const metadata = { title: "Settings (test fixture)", robots: { index: false } };

export default async function FixtureSettings() {
  await assertFixturesEnabled();
  return (
    <FixtureShell>
      <PageHeader eyebrow="You" title="Profile & settings" />
      <Card id="appearance">
        <CardTitle className="mb-1">Appearance</CardTitle>
        <p className="mb-4 text-footnote text-muted">Pick a theme. It changes everywhere straight away.</p>
        <ThemeFixture />
        <GlassPicker />
      </Card>
    </FixtureShell>
  );
}
