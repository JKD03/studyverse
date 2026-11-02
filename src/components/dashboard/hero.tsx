import { ArrowRight, Flame, Timer } from "lucide-react";
import { AvatarStage } from "@/components/avatars/avatar-stage";
import { ButtonLink, ProgressRing } from "@/components/ui/primitives";
import { AnimatedNumber } from "@/components/ui/animated-number";
import type { DashboardData } from "./types";

/**
 * The one bold moment on the dashboard: your companion's study corner beside the single next
 * action. Everything else on the page stays quiet so this reads first.
 */
export function DashboardHero({ d }: { d: DashboardData }) {
  const levelPct = d.level.needed > 0 ? (d.level.current / d.level.needed) * 100 : 0;
  const roadmapPct = d.roadmap.total ? Math.round((d.roadmap.done * 100) / d.roadmap.total) : 0;
  return (
    <section aria-labelledby="hero-title" className="overflow-hidden rounded-[var(--radius-hero)] bg-surface shadow-lift ring-1 ring-line/70 lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
      <div className="relative h-64 bg-[#f8ece8] sm:h-[340px] lg:h-auto lg:min-h-[340px] dark:bg-[#2b2233]">
        <AvatarStage avatarId={d.me.avatarId} variant="room" mode={d.studying ? "study" : "idle"} decor={d.me.decor}
          height="100%" className="lg:absolute lg:inset-0" animated={d.me.animated} reducedMotion={d.me.reducedMotion} accessory={d.me.accessory} greet links />
        <div className="glass-chip pointer-events-none absolute bottom-3 left-3 max-w-[calc(100%-5rem)] rounded-2xl px-3.5 py-2">
          <p className="font-display text-title-3 font-semibold leading-tight text-ink">{d.character.name}</p>
          <p className="line-clamp-1 text-caption font-semibold text-ink-soft">
            {d.studying ? `Studying with you${d.studying.goal ? `: ${d.studying.goal}` : ""}` : d.character.personality}
          </p>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-6 p-6 sm:p-7">
        <div>
          <p className="text-footnote font-bold text-pink-500">{d.greeting}, {d.me.name}</p>
          <h1 id="hero-title" className="mt-1.5 text-balance font-display text-title-1 font-semibold text-ink">
            {d.next ? <>Next up: {d.next.title}</> : "You've cleared the roadmap"}
          </h1>
          {d.next?.reason && <p className="mt-2 text-pretty text-callout text-ink-soft">{d.next.reason}</p>}
          <p className="mt-2 text-callout text-muted">{d.plan}</p>
          <div className="mt-5 grid gap-2 sm:flex sm:flex-wrap">
            <ButtonLink href={d.next ? `/topics/${d.next.id}` : "/roadmap"} size="lg">Continue learning <ArrowRight className="size-4" aria-hidden /></ButtonLink>
            <ButtonLink href="/study-room" variant="secondary" size="lg"><Timer className="size-4" aria-hidden /> {d.studying ? "Back to focus" : "Start focus session"}</ButtonLink>
          </div>
        </div>

        <dl className="grid grid-cols-3 gap-2 border-t border-line pt-5">
          <div>
            <dt className="text-caption font-bold text-muted">Level</dt>
            <dd className="mt-0.5 flex items-center gap-2">
              <ProgressRing value={levelPct} size={34} stroke={3.5} label={`Level ${d.level.level}, ${Math.round(levelPct)}% of the way to level ${d.level.level + 1}`}>
                <span className="font-display text-sm font-semibold">{d.level.level}</span>
              </ProgressRing>
            </dd>
            <dd className="mt-0.5 whitespace-nowrap text-caption tabular-nums text-muted"><AnimatedNumber value={d.level.xp} /> XP</dd>
          </div>
          <div>
            <dt className="text-caption font-bold text-muted">Streak</dt>
            <dd className="mt-0.5 flex items-center gap-1 font-display text-title-2 font-semibold"><Flame className="size-5 text-coral-500" aria-hidden />{d.streak.current}</dd>
            <dd className="text-caption text-muted">best {d.streak.best}</dd>
          </div>
          <div>
            <dt className="text-caption font-bold text-muted">Roadmap</dt>
            <dd className="mt-0.5 font-display text-title-2 font-semibold tabular-nums">{roadmapPct}%</dd>
            <dd className="text-caption text-muted">{d.roadmap.done} of {d.roadmap.total} topics</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
