import Link from "next/link";
import { LogOut } from "lucide-react";
import { requireOnboarded, getGroupContext } from "@/lib/data/session";
import { getLeaderboard } from "@/lib/data/progress";
import { levelProgress } from "@/lib/xp";
import { SideNav, MobileNav } from "@/components/shell/nav";
import { PartnerLiveRefresh, ThemeSync } from "@/components/shell/client-effects";
import { CharacterSvg } from "@/components/characters/character-svg";
import { ProgressRing } from "@/components/ui/primitives";
import { signOut } from "@/app/actions/activity";
import { Buddy } from "@/components/avatars/buddy";
import { AnimatedNumber } from "@/components/ui/animated-number";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireOnboarded();
  const [ctx, board] = await Promise.all([getGroupContext(), getLeaderboard().catch(() => [])]);
  const me = board.find((r) => r.user_id === profile.id);
  const xp = me?.lifetime_xp ?? 0;
  const lvl = levelProgress(xp);
  const prefs = profile.preferences;
  const levelPct = lvl.needed > 0 ? (lvl.current / lvl.needed) * 100 : 0;

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_1fr]">
      <ThemeSync theme={prefs.theme ?? "light"} reducedMotion={!!prefs.reducedMotion} />
      <PartnerLiveRefresh partnerId={ctx.partner?.id ?? null} />

      {/* Floating sidebar: a regular-weight glass layer that content never scrolls beneath. */}
      <aside className="glass sticky top-3 z-(--z-nav) m-3 mr-0 hidden h-[calc(100vh-1.5rem)] flex-col rounded-[var(--radius-panel)] px-3 pb-3 pt-5 lg:flex">
        <Link href="/dashboard" className="mb-5 flex items-center gap-2 rounded-xl px-3">
          <CharacterSvg id="bunny" size={30} title="Studyverse" />
          <span className="font-display text-title-3 font-semibold text-ink">Studyverse</span>
        </Link>
        <div className="scroll-fade -mx-1 flex-1 overflow-y-auto px-1 [scrollbar-width:none]">
          <SideNav />
        </div>
        <div className="mt-3 rounded-[1.25rem] bg-white/70 p-2.5 shadow-[0_1px_2px_rgb(60_40_70/0.06)] dark:bg-white/5">
          <Link href="/characters/customize" className="flex items-center gap-2.5 rounded-xl p-1 transition-colors hover:bg-white/60 dark:hover:bg-white/5">
            <ProgressRing value={levelPct} size={46} stroke={3.5} label={`Level ${lvl.level}, ${Math.round(levelPct)}% to level ${lvl.level + 1}`}>
              <CharacterSvg id={profile.avatar_id} size={34} accessory={profile.cosmetics?.accessory} tint={profile.cosmetics?.tint} />
            </ProgressRing>
            <div className="min-w-0">
              <p className="truncate text-callout font-bold text-ink">{profile.display_name}</p>
              <p className="text-caption text-muted">Level {lvl.level} · <AnimatedNumber value={xp} className="tabular-nums" /> XP</p>
            </div>
          </Link>
          <form action={signOut} className="mt-1">
            <button type="submit" className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-caption font-bold text-muted transition-colors hover:bg-white/60 hover:text-ink dark:hover:bg-white/5">
              <LogOut className="size-3.5" aria-hidden /> Sign out
            </button>
          </form>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="glass-strong sticky top-2 z-(--z-sticky) mx-2 mt-2 flex items-center justify-between rounded-[1.4rem] py-1.5 pl-3 pr-1.5 lg:hidden">
          <Link href="/dashboard" className="flex items-center gap-2 rounded-xl">
            <CharacterSvg id="bunny" size={28} title="Studyverse" />
            <span className="font-display text-title-3 font-semibold">Studyverse</span>
          </Link>
          <Link href="/characters" aria-label={`Level ${lvl.level}, ${xp} XP. Your character`}
            className="flex items-center gap-2 rounded-full bg-white/70 py-1 pl-3 pr-1 text-sm font-bold text-ink-soft dark:bg-white/10">
            <span>Lv {lvl.level}</span>
            <ProgressRing value={levelPct} size={34} stroke={3}>
              <CharacterSvg id={profile.avatar_id} size={24} accessory={profile.cosmetics?.accessory} />
            </ProgressRing>
          </Link>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:px-10 lg:pb-14 lg:pt-8">
          {children}
        </main>
      </div>
      <MobileNav />
      <Buddy avatarId={profile.avatar_id} accessory={profile.cosmetics?.accessory ?? null} reducedMotion={!!prefs.reducedMotion} />
    </div>
  );
}
