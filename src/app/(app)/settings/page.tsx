import { nowMs } from "@/lib/clock";
import { getGroupContext, db } from "@/lib/data/session";
import { PageHeader } from "@/components/ui/primitives";
import { SettingsForm } from "./settings-form";
import { GroupPanel } from "./group-panel";
import { IdentityPanel } from "./identity-panel";
import { ThemePicker } from "./theme-picker";
import { GlassPicker } from "./glass-picker";
import { CompanionPrefs, DashboardSettings } from "./display-prefs";
import { Card, CardTitle } from "@/components/ui/primitives";
import { dashboardPrefs, normalizeTheme, petPrefs } from "@/lib/theme";

export const metadata = { title: "Profile & settings" };

export default async function SettingsPage() {
  const ctx = await getGroupContext();
  const supabase = await db();
  const { data: invites } = ctx.group
    ? await supabase.from("group_invitations").select("expires_at, used_at, revoked_at, created_at").eq("group_id", ctx.group.id).order("created_at", { ascending: false }).limit(1)
    : { data: [] };
  const live = ((invites ?? []) as { expires_at: string; used_at: string | null; revoked_at: string | null }[])
    .find((i) => !i.used_at && !i.revoked_at && new Date(i.expires_at).getTime() > nowMs());

  return (
    <>
      <PageHeader eyebrow="You" title="Profile & settings" />
      <Card className="mb-5" id="appearance">
        <CardTitle className="mb-1">Appearance</CardTitle>
        <p className="mb-4 text-footnote text-muted">Pick a theme. It changes everywhere straight away and follows you to other devices.</p>
        <ThemePicker value={normalizeTheme(ctx.me.preferences.theme)} />
        <GlassPicker />
      </Card>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-5">
          <SettingsForm profile={ctx.me} />
          <DashboardSettings initial={dashboardPrefs(ctx.me.preferences)} />
        </div>
        <div className="space-y-5">
          <CompanionPrefs initial={petPrefs(ctx.me.preferences)} />
          <GroupPanel group={ctx.group ? { name: ctx.group.name } : null} partnerName={ctx.partner?.display_name ?? null}
            liveInviteExpires={live?.expires_at ?? null} />
          <IdentityPanel />
        </div>
      </div>
    </>
  );
}
