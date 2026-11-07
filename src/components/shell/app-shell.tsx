import Link from "next/link";
import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { SideNav, MobileNav } from "@/components/shell/nav";
import { NotificationsMenu, ProfileMenu, SearchBox, SettingsLink, SidebarToggle, type Notice } from "@/components/shell/topbar";
import { CharacterSvg } from "@/components/characters/character-svg";
import { ProgressRing } from "@/components/ui/primitives";
import { FloatingPet } from "@/components/avatars/pet";
import { AnimatedNumber } from "@/components/ui/animated-number";
import type { PetPrefs } from "@/lib/theme";

export interface ShellProfile {
  name: string; avatarId: string | null; accessory: string | null; tint: string | null;
  level: number; levelPct: number; xp: number; reducedMotion: boolean; pet: PetPrefs;
}

/**
 * The signed-in frame: floating glass sidebar (icon rail on tablets or when collapsed), a compact
 * header with search, notifications and the account menu, the phone tab bar and the companion.
 */
export function AppShell({ profile, notices, signOut, children }: { profile: ShellProfile; notices: Notice[]; signOut: () => Promise<void>; children: ReactNode }) {
  const lvl = { level: profile.level };
  const levelPct = profile.levelPct;
  const xp = profile.xp;
  return (
    <div className="app-shell min-h-screen md:grid md:grid-cols-[var(--nav-w)_minmax(0,1fr)] md:transition-[grid-template-columns] md:duration-(--dur-slow) md:ease-out-strong">
      {/* Floating sidebar: a regular-weight glass layer that content never scrolls beneath. */}
      <aside className="glass sticky top-3 z-(--z-nav) m-3 mr-0 hidden h-[calc(100dvh-1.5rem)] flex-col rounded-[var(--radius-panel)] px-3 pb-3 pt-4 md:flex rail:px-2">
        <Link href="/dashboard" className="mb-4 flex items-center gap-2 rounded-xl px-2 rail:justify-center rail:px-0" title="Studyverse home">
          <CharacterSvg id="hamster_white" size={30} title="Studyverse" />
          <span className="font-display text-title-3 font-semibold text-ink rail:sr-only">Studyverse</span>
        </Link>
        <div className="scroll-fade -mx-1 flex-1 overflow-y-auto px-1 [scrollbar-width:none]">
          <SideNav />
        </div>
        <div className="mt-3 rounded-[1.25rem] bg-white/60 p-2 shadow-[0_1px_2px_rgb(20_45_90/0.06)] dark:bg-white/5 rail:bg-transparent rail:p-0 rail:shadow-none">
          <Link href="/characters" className="flex items-center gap-2.5 rounded-xl p-1 transition-colors hover:bg-white/60 dark:hover:bg-white/5 rail:justify-center" title={`Level ${lvl.level}`}>
            <ProgressRing value={levelPct} size={44} stroke={3.5} label={`Level ${lvl.level}, ${Math.round(levelPct)}% to level ${lvl.level + 1}`}>
              <CharacterSvg id={profile.avatarId} size={32} accessory={profile.accessory} tint={profile.tint} />
            </ProgressRing>
            <span className="min-w-0 rail:sr-only">
              <span className="block truncate text-callout font-bold text-ink">{profile.name}</span>
              <span className="block text-caption text-muted">Level {lvl.level} · <AnimatedNumber value={xp} className="tabular-nums" /> XP</span>
            </span>
          </Link>
          <div className="mt-1 flex justify-end rail:justify-center"><SidebarToggle /></div>
        </div>
      </aside>

      <div className="min-w-0">
        <header className="glass-strong sticky top-2 z-(--z-sticky) mx-2 mt-2 flex items-center gap-2 rounded-[1.4rem] py-1.5 pl-3 pr-1.5 md:mx-4 md:mt-3 md:pl-2 lg:mx-6 lg:pl-1.5">
          <Link href="/dashboard" className="flex items-center gap-1.5 rounded-xl md:hidden" aria-label="Studyverse home">
            <CharacterSvg id="hamster_white" size={28} title="Studyverse" />
            <span className="font-display text-lg font-semibold">Studyverse</span>
          </Link>
          <SearchBox className="hidden max-w-xl flex-1 sm:block" />
          <div className="ml-auto flex items-center gap-1.5">
            <Link href="/search" className="glass-chip glass-press grid size-10 place-items-center rounded-full text-ink-soft sm:hidden" aria-label="Search"><Search className="size-[18px]" aria-hidden /></Link>
            <NotificationsMenu notices={notices} />
            <span className="hidden md:block"><SettingsLink /></span>
            <ProfileMenu name={profile.name} avatarId={profile.avatarId} accessory={profile.accessory} level={lvl.level} signOut={signOut} />
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-[1440px] px-4 pb-36 pt-6 sm:px-6 md:pb-16 lg:px-10 lg:pt-8">
          {children}
        </main>
      </div>
      <MobileNav />
      <FloatingPet avatarId={profile.avatarId} accessory={profile.accessory} reducedMotion={profile.reducedMotion} prefs={profile.pet} />
    </div>
  );
}
