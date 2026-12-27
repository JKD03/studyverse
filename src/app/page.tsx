import Link from "next/link";
import { ArrowRight, BrainCircuit, CalendarClock, Coffee, Crown, Gauge, Map } from "lucide-react";
import { CharacterSvg } from "@/components/characters/character-svg";
import { PetDock } from "@/components/characters/pet-dock";
import { LiquidLens } from "@/components/ui/liquid-lens";
import { Orbs } from "@/components/ui/orbs";
import { ButtonLink } from "@/components/ui/primitives";
import { getUserId } from "@/lib/data/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { tracks, problems } from "../../content";

export default async function LandingPage() {
  const signedIn = isSupabaseConfigured ? Boolean(await getUserId()) : false;
  const topicCount = tracks.reduce((s, t) => s + t.topics.length, 0);
  const videoCount = new Set(tracks.flatMap((t) => t.topics.flatMap((x) => (x.resources ?? []).map((r) => r.url)))).size;

  return (
    <div className="min-h-screen">
      <Orbs />
      <header className="scroll-edge sticky top-0 z-(--z-sticky) px-4 pt-3">
        <div className="glass relative mx-auto flex max-w-5xl items-center justify-between rounded-full py-1.5 pl-4 pr-1.5">
          <LiquidLens />
          <Link href="/" className="flex items-center gap-2 rounded-full">
            <CharacterSvg id="bunny" size={32} title="Studyverse" />
            <span className="font-display text-title-3 font-semibold">Studyverse</span>
          </Link>
          <ButtonLink href={signedIn ? "/dashboard" : "/login"} variant="secondary" size="md">
            {signedIn ? "Open dashboard" : "Sign in"}
          </ButtonLink>
        </div>
      </header>

      <main id="main">
        <section className="stagger mx-auto max-w-6xl px-5 pb-20 pt-14 text-center sm:pt-24">
          <p className="text-callout font-semibold text-primary-500">For two partners preparing for SDE-2</p>
          <h1 className="mx-auto mt-4 max-w-4xl text-balance font-display text-[2.75rem] font-semibold leading-[1.04] tracking-[-0.035em] text-ink sm:text-[4.5rem]">
            A cosy study world that takes interviews seriously.
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg leading-relaxed text-ink-soft sm:text-xl">
            {tracks.length} learning tracks, {topicCount} topics, {problems.length} curated practice problems and {videoCount} verified video lessons,
            with spaced revision, mock interviews, honest readiness scores and a partner to race topic by topic.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <ButtonLink href={signedIn ? "/dashboard" : "/login"} size="lg">
              {signedIn ? "Continue learning" : "Start your universe"} <ArrowRight className="size-4" aria-hidden />
            </ButtonLink>
            <ButtonLink href="#how" variant="secondary" size="lg">How it works</ButtonLink>
          </div>

          {/* The companions, in a dock: it magnifies under the pointer, and each one hops when clicked. */}
          <div className="mx-auto mt-16 w-fit max-w-full sm:mt-24">
            <PetDock />
            <p className="mt-5 text-callout text-muted">Pick one of ten companions, and give one a poke. Swap any time; it never affects scoring.</p>
          </div>
        </section>

        <section id="how" className="mx-auto grid max-w-6xl scroll-mt-20 gap-4 px-5 py-10 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Map, title: "Dependency-aware roadmap", body: "DSA, system design, LLD, databases, OS & networking, engineering practice, projects and interview skills, unlocked in a sensible order." },
            { icon: BrainCircuit, title: "Read, watch, practise, test", body: "Original notes with code in your language, verified Love Babbar lessons and more, LeetCode practice with honest attempt logs, and server-graded assessments." },
            { icon: CalendarClock, title: "Spaced revision", body: "Missed or hinted problems come back on a schedule. Mastery needs independent solves and a successful later review, not checkbox clicking." },
            { icon: Crown, title: "Fair, friendly competition", body: "Topic leaders, weekly and lifetime leaderboards. XP is validated on the server and can't be farmed." },
            { icon: Coffee, title: "Shared study room", body: "Focus sessions with live presence, session goals and cosy character reactions." },
            { icon: Gauge, title: "Evidence-based readiness", body: "See exactly how each score is calculated from completion, mastery, retention and partner-reviewed mocks. No hiring predictions." },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} data-tilt className="sheet group rounded-[var(--radius-panel)] p-7">
              <span className="app-icon accent-fill mb-5 size-12 rounded-[0.95rem]"><Icon className="size-6" aria-hidden /></span>
              <h2 className="font-display text-title-3 font-semibold">{title}</h2>
              <p className="mt-2 text-callout leading-relaxed text-ink-soft">{body}</p>
            </div>
          ))}
        </section>

        <section className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="text-center font-display text-title-1 font-semibold sm:text-display">Eight tracks</h2>
          <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {tracks.map((t) => (
              <div key={t.id} data-tilt className="tile tile-press rounded-[var(--radius-card)] p-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="grid size-10 place-items-center rounded-[0.85rem] font-display text-lg font-semibold text-[#22304a] shadow-[var(--bevel),var(--drop-shadow)]" style={{ background: t.color }}>{t.code}</span>
                  <span className="text-footnote font-medium text-muted">{t.topics.length} topics</span>
                </div>
                <p className="font-semibold text-ink">{t.title}</p>
                <p className="mt-1 text-footnote leading-relaxed text-muted">{t.summary}</p>
              </div>
            ))}
          </div>
          <p className="mx-auto mt-10 max-w-2xl text-center text-footnote text-muted">
            Studyverse helps you measure and improve your preparation. Completing it doesn&apos;t guarantee an offer, but it will make your evidence honest.
          </p>
        </section>
      </main>

      <footer className="px-5 pb-10 pt-4 text-center text-footnote text-muted">
        <Link href="/privacy" className="underline">Privacy</Link> · Problem statements live on LeetCode, GeeksforGeeks, DSAMaster and takeUforward · Videos belong to their creators.
      </footer>
    </div>
  );
}
