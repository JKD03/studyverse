import { requireOnboarded, getGroupContext, db } from "@/lib/data/session";
import { getLeaderboard } from "@/lib/data/progress";
import { levelProgress } from "@/lib/xp";
import { normalizeTheme, petPrefs } from "@/lib/theme";
import { nowMs } from "@/lib/clock";
import { relativeTime } from "@/lib/format";
import type { Notice } from "@/components/shell/topbar";
import { PrankInbox } from "@/components/competition/pranks";
import { AppShell } from "@/components/shell/app-shell";
import { PartnerLiveRefresh, ThemeSync } from "@/components/shell/client-effects";
import { signOut } from "@/app/actions/activity";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireOnboarded();
  const now = nowMs();
  const supabase = await db();
  const ctx = await getGroupContext();
  const ids = ctx.members.map((m) => m.id);
  const [board, dueRes, partnerSessionRes, awardsRes] = await Promise.all([
    getLeaderboard().catch(() => []),
    supabase.from("revision_queue").select("id", { count: "exact", head: true }).eq("user_id", profile.id).eq("status", "pending").lte("due_at", new Date(now).toISOString()),
    ctx.partner ? supabase.from("study_sessions").select("goal, started_at").eq("user_id", ctx.partner.id).eq("status", "active").maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("user_achievements").select("user_id, achievement_id, awarded_at, achievements(title)").in("user_id", ids)
      .gte("awarded_at", new Date(now - 3 * 86_400_000).toISOString()).order("awarded_at", { ascending: false }).limit(4),
  ]);
  const me = board.find((r) => r.user_id === profile.id);
  const xp = me?.lifetime_xp ?? 0;
  const lvl = levelProgress(xp);
  const prefs = profile.preferences;
  const levelPct = lvl.needed > 0 ? (lvl.current / lvl.needed) * 100 : 0;

  // Notifications are built from what's actually true right now; nothing is stored or invented.
  const notices: Notice[] = [];
  if (dueRes.count) notices.push({ id: "due", text: `${dueRes.count} revision${dueRes.count === 1 ? " is" : "s are"} due`, href: "/revision", tone: "you" });
  const ps = partnerSessionRes.data as { goal: string | null; started_at: string } | null;
  if (ctx.partner && ps) notices.push({ id: "partner-studying", text: `${ctx.partner.display_name} is studying${ps.goal ? `: ${ps.goal}` : ""}`, when: `started ${relativeTime(ps.started_at, now)}`, href: "/study-room", tone: "rival" });
  for (const a of (awardsRes.data ?? []) as unknown as { user_id: string; achievement_id: string; awarded_at: string; achievements: { title: string } | null }[]) {
    const mine = a.user_id === profile.id;
    notices.push({
      id: `a-${a.user_id}-${a.achievement_id}`, href: "/achievements", tone: mine ? "you" : "rival", when: relativeTime(a.awarded_at, now),
      text: `${mine ? "You" : ctx.partner?.display_name ?? "Your partner"} unlocked “${a.achievements?.title ?? a.achievement_id.replace(/_/g, " ")}”`,
    });
  }

  return (
    <>
      <ThemeSync theme={normalizeTheme(prefs.theme)} reducedMotion={!!prefs.reducedMotion} />
      <PartnerLiveRefresh partnerId={ctx.partner?.id ?? null} />
      {ctx.partner && <PrankInbox key={ctx.partner.id} partner={ctx.partner.display_name} />}
      <AppShell notices={notices} signOut={signOut} profile={{
        name: profile.display_name, avatarId: profile.avatar_id, accessory: profile.cosmetics?.accessory ?? null, tint: profile.cosmetics?.tint ?? null,
        level: lvl.level, levelPct, xp, reducedMotion: !!prefs.reducedMotion, pet: petPrefs(prefs),
      }}>
        {children}
      </AppShell>
    </>
  );
}
