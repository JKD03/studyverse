import Link from "next/link";
import { LogOut } from "lucide-react";
import { requireOnboarded, getGroupContext } from "@/lib/data/session";
import { getLeaderboard } from "@/lib/data/progress";
import { levelProgress } from "@/lib/xp";
import { SideNav, MobileNav } from "@/components/shell/nav";
import { PartnerLiveRefresh, ThemeSync } from "@/components/shell/client-effects";
import { CharacterSvg } from "@/components/characters/character-svg";
import { ProgressBar } from "@/components/ui/primitives";
import { signOut } from "@/app/actions/activity";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireOnboarded();
  const [ctx, board] = await Promise.all([getGroupContext(), getLeaderboard().catch(() => [])]);
  const me = board.find((r) => r.user_id === profile.id);
  const xp = me?.lifetime_xp ?? 0;
  const lvl = levelProgress(xp);
  const prefs = profile.preferences;

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <ThemeSync theme={prefs.theme ?? "light"} reducedMotion={!!prefs.reducedMotion} />
      <PartnerLiveRefresh partnerId={ctx.partner?.id ?? null} />

      <aside className="sticky top-0 hidden h-screen flex-col border-r border-line bg-bg-soft/60 px-3 py-5 lg:flex">
        <Link href="/dashboard" className="mb-6 flex items-center gap-2 px-3">
          <CharacterSvg id="bunny" size={32} title="Studyverse" />
          <span className="font-display text-xl font-semibold text-ink">Studyverse</span>
        </Link>
        <div className="flex-1 overflow-y-auto pr-1">
          <SideNav />
        </div>
        <div className="mt-4 rounded-2xl border border-line bg-surface p-3">
          <Link href="/characters/customize" className="flex items-center gap-2.5">
            <CharacterSvg id={profile.avatar_id} size={40} accessory={profile.cosmetics?.accessory} tint={profile.cosmetics?.tint} />
            <div className="min-w-0">
              <p className="truncate font-bold text-ink">{profile.display_name}</p>
              <p className="text-xs text-muted">Level {lvl.level} · {xp.toLocaleString()} XP</p>
            </div>
          </Link>
          <ProgressBar value={lvl.current} max={lvl.needed} size="sm" className="mt-2.5" label="Progress to next level" />
          <form action={signOut} className="mt-2">
            <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-bold text-muted hover:bg-surface-2 hover:text-ink">
              <LogOut className="size-3.5" /> Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-bg/90 px-4 py-2.5 backdrop-blur lg:hidden">
          <Link href="/dashboard" className="flex items-center gap-2">
            <CharacterSvg id="bunny" size={28} title="Studyverse" />
            <span className="font-display text-lg font-semibold">Studyverse</span>
          </Link>
          <Link href="/settings" className="flex items-center gap-2 text-sm font-bold text-ink-soft">
            Lv {lvl.level}
            <CharacterSvg id={profile.avatar_id} size={30} accessory={profile.cosmetics?.accessory} />
          </Link>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
