import { DashboardView } from "@/components/dashboard/dashboard-view";
import { assertFixturesEnabled, FixtureShell } from "../fixture-shell";
import { sampleDashboard, type FixtureState } from "../sample";

export const metadata = { title: "Dashboard (test fixture)", robots: { index: false } };

export default async function FixtureDashboard({ searchParams }: PageProps<"/e2e/dashboard">) {
  await assertFixturesEnabled();
  const sp = await searchParams;
  const state = (["battle", "solo", "empty", "leading"].includes(String(sp.state)) ? sp.state : "battle") as FixtureState;
  const pet = { visible: sp.pet !== "hidden", speech: sp.speech !== "off", idle: sp.idle !== "off" };
  return (
    <FixtureShell pet={pet}>
      <DashboardView d={sampleDashboard(state)} />
    </FixtureShell>
  );
}
