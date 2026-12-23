import Link from "next/link";
import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { SideNav, MobileNav } from "@/components/shell/nav";
import { NotificationsMenu, ProfileMenu, SearchBox, SettingsLink, SidebarToggle, type Notice } from "@/components/shell/topbar";
import { CharacterSvg } from "@/components/characters/character-svg";
import { LiquidLens } from "@/components/ui/liquid-lens";
import { ProgressRing } from "@/components/ui/primitives";
import { FloatingPet } from "@/components/avatars/pet";
import { AnimatedNumber } from "@/components/ui/animated-number";
import type { PetPrefs } from "@/lib/theme";

export interface ShellProfile {
  name: string; avatarId: string | null; accessory: string | null; tint: string | null;
  level: number; levelPct: number; xp: number; reducedMotion: boolean; pet: PetPrefs;
}

/**
 * The signed-in frame: floating glass sidebar (icon rail on tablets or when collapsed), a header
 * of separate glass capsules (search on the left, account controls on the right) that content
 * scrolls beneath, the phone tab bar and the companion.
 */
export function AppShell({ profile, notices, signOut, children }: { profile: ShellProfile; notices: Notice[]; signOut: () => Promise<void>; children: ReactNode }) {
  const lvl = { level: profile.level };
  const levelPct = profile.levelPct;
  const xp = profile.xp;
  return (
    <div className="app-shell min-h-screen md:grid md:grid-cols-[var(--nav-w)_minmax(0,1fr)] md:transition-[grid-template-columns] md:duration-(--dur-slow) md:ease-out-strong">
      {/* Floating sidebar: a regular-weight glass layer that content never scrolls beneath. */}
      <aside className="glass sticky top-3 z-(--z-nav) m-3 mr-0 hidden h-[calc(100dvh-1.5rem)] flex-col rounded-[var(--radius-panel)] px-2.5 pb-2.5 pt-4 md:flex rail:px-2">
        <Link href="/dashboard" className="mb-4 flex items-center gap-2 rounded-xl px-2 rail:justify-center rail:px-0" title="Studyverse home">
          <CharacterSvg id="bunny" size={30} title="Studyverse" />
          <span className="font-display text-title-3 font-semibold text-ink rail:sr-only">Studyverse</span>
        </Link>
        <div className="scroll-fade flex-1 overflow-y-auto py-1 [scrollbar-width:none]">
          <SideNav />
        </div>
        <div className="mt-2 flex items-center gap-1 rounded-[1.375rem] tile p-1.5 rail:flex-col rail:bg-none rail:bg-transparent rail:p-0 rail:shadow-none">
          <Link href="/characters" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl p-1 transition-colors hover:bg-surface-2 rail:justify-center" title={`Level ${lvl.level}`}>
            <ProgressRing value={levelPct} size={44} stroke={3.5} label={`Level ${lvl.level}, ${Math.round(levelPct)}% to level ${lvl.level + 1}`}>
              <CharacterSvg id={profile.avatarId} size={32} accessory={profile.accessory} tint={profile.tint} />
            </ProgressRing>
            <span className="min-w-0 rail:sr-only">
              <span className="block truncate text-callout font-semibold text-ink">{profile.name}</span>
              <span className="block text-caption text-muted">Level {lvl.level} · <AnimatedNumber value={xp} className="tabular-nums" /> XP</span>
            </span>
          </Link>
          <SidebarToggle />
        </div>
      </aside>

      <div className="min-w-0">
        <header className="scroll-edge sticky top-0 z-(--z-sticky) flex items-center gap-2 px-4 pb-1 pt-3 sm:px-6 lg:px-10">
          <Link href="/dashboard" className="flex items-center gap-1.5 rounded-xl md:hidden" aria-label="Studyverse home">
            <CharacterSvg id="bunny" size={28} title="Studyverse" />
            <span className="font-display text-lg font-semibold">Studyverse</span>
          </Link>
          <SearchBox className="hidden max-w-xl flex-1 sm:block" />
          <div className="glass relative ml-auto flex items-center gap-0.5 rounded-full p-1">
            <LiquidLens />
            <Link href="/search" className="grid size-10 place-items-center rounded-full text-ink-soft transition-[background-color,transform] duration-(--dur-fast) active:scale-95 active:bg-surface-2 sm:hidden" aria-label="Search"><Search className="size-[18px]" aria-hidden /></Link>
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
