import { nowMs } from "@/lib/clock";
import { getGroupContext, db } from "@/lib/data/session";
import { PageHeader } from "@/components/ui/primitives";
import { SettingsForm } from "./settings-form";
import { GroupPanel } from "./group-panel";
import { IdentityPanel } from "./identity-panel";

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
      <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
        <SettingsForm profile={ctx.me} />
        <div className="space-y-5">
          <GroupPanel group={ctx.group ? { name: ctx.group.name } : null} partnerName={ctx.partner?.display_name ?? null}
            liveInviteExpires={live?.expires_at ?? null} />
          <IdentityPanel />
        </div>
      </div>
    </>
  );
}
