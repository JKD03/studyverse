import Link from "next/link";
import { ArrowRight, BrainCircuit, CalendarClock, Coffee, Crown, Gauge, Map } from "lucide-react";
import { CharacterSvg } from "@/components/characters/character-svg";
import { ButtonLink } from "@/components/ui/primitives";
import { CHARACTERS } from "@/lib/characters";
import { getUserId } from "@/lib/data/session";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { tracks, problems } from "../../content";

export default async function LandingPage() {
  const signedIn = isSupabaseConfigured ? Boolean(await getUserId()) : false;
  const topicCount = tracks.reduce((s, t) => s + t.topics.length, 0);
  const videoCount = new Set(tracks.flatMap((t) => t.topics.flatMap((x) => (x.resources ?? []).map((r) => r.url)))).size;

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-2">
          <CharacterSvg id="bunny" size={34} title="Studyverse" />
          <span className="font-display text-title-3 font-semibold">Studyverse</span>
        </Link>
        <ButtonLink href={signedIn ? "/dashboard" : "/login"} variant="secondary" size="sm">
          {signedIn ? "Open dashboard" : "Sign in"}
        </ButtonLink>
      </header>

      <main id="main">
        <section className="mx-auto grid max-w-6xl items-center gap-10 px-5 pb-16 pt-6 lg:grid-cols-[1.15fr_1fr] lg:pt-14">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary-100 px-3 py-1 text-sm font-bold text-primary-700 dark:bg-primary-700/25 dark:text-primary-100">
              For two partners preparing for SDE-2
            </p>
            <h1 className="font-display text-[2.6rem] font-semibold leading-[1.08] text-ink sm:text-6xl">
              A cosy study world <span className="text-primary-500">that takes interviews seriously.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-ink-soft">
              {tracks.length} learning tracks, {topicCount} topics, {problems.length} curated practice problems and {videoCount} verified video lessons —
              with spaced revision, mock interviews, honest readiness scores and a partner to race topic by topic.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href={signedIn ? "/dashboard" : "/login"} size="lg">
                {signedIn ? "Continue learning" : "Start your universe"} <ArrowRight className="size-4" />
              </ButtonLink>
              <ButtonLink href="#how" variant="ghost" size="lg">How it works</ButtonLink>
            </div>
          </div>
          <div className="relative rounded-[2rem] border border-line bg-gradient-to-br from-primary-50 via-secondary-50 to-sky-100 p-4 shadow-lift sm:p-8 dark:from-primary-700/15 dark:via-secondary-700/15 dark:to-sky-700/15">
            <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
              {CHARACTERS.map((c, i) => (
                <div key={c.id} className="grid place-items-center rounded-2xl bg-surface/70 p-1 sm:p-2">
                  <CharacterSvg id={c.id} size={64} className="h-auto w-full max-w-16" mood={i % 3 === 0 ? "happy" : "idle"} animated={i % 2 === 0} />
                </div>
              ))}
            </div>
            <p className="mt-5 text-center text-sm text-ink-soft">Pick one of ten companions. Swap any time — it never affects scoring.</p>
          </div>
        </section>

        <section id="how" className="border-y border-line bg-bg-soft/70">
          <div className="mx-auto grid max-w-6xl gap-5 px-5 py-14 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Map, title: "Dependency-aware roadmap", body: "DSA, system design, LLD, databases, OS & networking, engineering practice, projects and interview skills — unlocked in a sensible order." },
              { icon: BrainCircuit, title: "Read · watch · practise · test", body: "Original notes with code in your language, verified Love Babbar lessons and more, LeetCode practice with honest attempt logs, and server-graded assessments." },
              { icon: CalendarClock, title: "Spaced revision", body: "Missed or hinted problems come back on a schedule. Mastery needs independent solves and a successful later review — not checkbox clicking." },
              { icon: Crown, title: "Fair, friendly competition", body: "Topic leaders, weekly and lifetime leaderboards. XP is validated on the server and can't be farmed." },
              { icon: Coffee, title: "Shared study room", body: "Focus sessions with live presence, session goals and cosy character reactions." },
              { icon: Gauge, title: "Evidence-based readiness", body: "See exactly how each score is calculated from completion, mastery, retention and partner-reviewed mocks. No hiring predictions." },
            ].map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-3xl border border-line bg-surface p-6 shadow-soft">
                <Icon className="mb-3 size-6 text-primary-500" aria-hidden />
                <h2 className="font-display text-title-3 font-semibold">{title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-14">
          <h2 className="font-display text-title-1 font-semibold">Eight tracks</h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {tracks.map((t) => (
              <div key={t.id} className="rounded-2xl border border-line bg-surface p-4">
                <div className="mb-2 flex items-center gap-2">
                  <span className="grid size-8 place-items-center rounded-xl font-display font-semibold text-[#2d2433]" style={{ background: t.color }}>{t.code}</span>
                  <span className="text-xs font-bold text-muted">{t.topics.length} topics</span>
                </div>
                <p className="font-bold text-ink">{t.title}</p>
                <p className="mt-1 text-sm text-muted">{t.summary}</p>
              </div>
            ))}
          </div>
          <p className="mt-10 text-sm text-muted">
            Studyverse helps you measure and improve your preparation. Completing it doesn&apos;t guarantee an offer — but it will make your evidence honest.
          </p>
        </section>
      </main>

      <footer className="border-t border-line px-5 py-8 text-center text-sm text-muted">
        <Link href="/privacy" className="underline">Privacy</Link> · Problem statements live on LeetCode, GeeksforGeeks and DSAMaster · Videos belong to their creators.
      </footer>
    </div>
  );
}
