import Link from "next/link";
import { ArrowRight, CalendarClock, Check, Clock, Flame, Swords, Target, Trophy, Users } from "lucide-react";
import { CharacterSvg } from "@/components/characters/character-svg";
import { AchievementIcon } from "@/components/icons";
import { ButtonLink, Card, CardTitle, EmptyState, ProgressBar, StateBadge, cn } from "@/components/ui/primitives";
import type { DashboardData } from "./types";

const more = (href: string, label: string) => (
  <Link href={href} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-footnote font-bold text-primary-500 transition-colors hover:bg-primary-100 hover:text-primary-700 dark:hover:bg-primary-500/15 dark:hover:text-primary-300">
    {label}<ArrowRight className="size-3.5" aria-hidden />
  </Link>
);

/** Compact greeting: who you are, how the battle stands, today's streak. No illustration. */
export function Greeting({ d }: { d: DashboardData }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-balance font-display text-title-1 font-semibold text-ink">{d.greeting}, {d.me.name}</h1>
        <p className="mt-1 text-pretty text-callout text-ink-soft" data-testid="motivation">{d.motivation}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {d.studying && (
          <Link href="/study-room" className="glass-tinted inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-footnote font-bold text-ink">
            <span className="size-2 animate-pulse rounded-full bg-mint-500" aria-hidden />Focus session running
          </Link>
        )}
        <span className="glass-chip inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-footnote font-bold text-ink">
          <Flame className="size-4 text-coral-500" aria-hidden />{d.streak.current}-day streak
        </span>
      </div>
    </header>
  );
}

export function QuickStats({ d }: { d: DashboardData }) {
  return (
    <section aria-label="Your statistics" className="@container">
      <ul className="grid grid-cols-2 gap-3 @lg:grid-cols-4 @5xl:grid-cols-8">
        {d.stats.map(({ label, value, hint, href, icon: Icon }) => (
          <li key={label}>
            <Link href={href} className="group flex h-full flex-col rounded-[var(--radius-card)] border border-line/80 bg-surface p-3.5 shadow-soft transition-[transform,box-shadow,border-color] duration-(--dur-base) ease-out-strong hover:-translate-y-0.5 hover:border-primary-200 hover:shadow-lift active:scale-[0.98] dark:hover:border-primary-500/40">
              <span className="flex items-center justify-between text-caption font-bold text-muted">
                {label}
                <Icon className="size-4 text-primary-500 transition-transform duration-(--dur-base) group-hover:scale-110" aria-hidden />
              </span>
              <span className="mt-1.5 font-display text-title-2 font-semibold tabular-nums text-ink">{value}</span>
              <span className="mt-auto truncate pt-0.5 text-caption text-muted">{hint}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DailyGoals({ d }: { d: DashboardData }) {
  return (
    <Card className="min-w-0">
      <CardTitle icon={<Target className="size-5" />}>Today&apos;s goals</CardTitle>
      <ul className="space-y-4">
        {d.quests.map((q) => {
          const done = q.value >= q.target;
          return (
            <li key={q.label}>
              <Link href={q.href} className="group block rounded-xl">
                <span className="flex items-center justify-between gap-3 text-callout">
                  <span className={cn("flex items-center gap-2 font-bold", done ? "text-mint-700 dark:text-mint-300" : "text-ink group-hover:text-primary-500")}>
                    <span className={cn("grid size-5 place-items-center rounded-full border transition-[background-color,border-color] duration-(--dur-base)",
                      done ? "border-mint-500 bg-mint-500 text-white" : "border-line-strong")}>
                      {done && <Check className="size-3 animate-[medal_var(--spring-bouncy-dur)_var(--spring-bouncy)_both]" strokeWidth={3} aria-hidden />}
                    </span>
                    {q.label}
                  </span>
                  <span className="text-footnote tabular-nums text-muted">{Math.min(q.value, q.target)}/{q.target}</span>
                </span>
                <ProgressBar value={q.value} max={q.target} tone={done ? "mint" : "primary"} size="sm" className="mt-2" label={q.label} />
              </Link>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-footnote text-muted">{d.plan}</p>
    </Card>
  );
}

export function ContinueLearning({ d }: { d: DashboardData }) {
  const n = d.next;
  if (!n) {
    return (
      <Card className="min-w-0">
        <EmptyState title="You've cleared the roadmap" action={<ButtonLink href="/assess" size="sm">Take a mixed test</ButtonLink>}>
          Every topic is complete. Keep it sharp with tests and revision.
        </EmptyState>
      </Card>
    );
  }
  return (
    <Card className="flex min-w-0 flex-col" data-testid="continue-learning">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-footnote font-bold text-muted">Continue learning</p>
        {n.track && <span className="rounded-md px-1.5 py-0.5 text-caption font-extrabold text-[#2d2433]" style={{ background: n.track.color }}>{n.track.code} · {n.track.title}</span>}
      </div>
      <h2 className="mt-2 text-balance font-display text-title-2 font-semibold text-ink">{n.title}</h2>
      {n.reason && <p className="mt-1 text-footnote text-ink-soft">{n.reason}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-caption text-muted">
        <StateBadge state={n.state} />
        <span className="inline-flex items-center gap-1"><Clock className="size-3.5" aria-hidden />~{n.estimatedHours}h</span>
        <span>{n.lastVisited ? `Last visited ${n.lastVisited}` : "Not started yet"}</span>
      </div>
      <ProgressBar value={n.mastery} tone="primary" size="sm" className="mt-3" label={`${n.title} mastery ${n.mastery}%`} />
      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <ButtonLink href={`/topics/${n.id}`}>Continue learning <ArrowRight className="size-4" aria-hidden /></ButtonLink>
        {d.moreRecs[0] && <ButtonLink href={`/topics/${d.moreRecs[0].id}`} variant="ghost">Or {d.moreRecs[0].title}</ButtonLink>}
      </div>
    </Card>
  );
}

/** Floating glass shortcuts for the actions people reach for most. */
export function QuickActions({ d }: { d: DashboardData }) {
  return (
    <nav aria-label="Quick actions" className="-mx-4 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:mx-0 sm:px-0">
      <ul className="flex min-w-max gap-2 sm:min-w-0 sm:flex-wrap">
        {d.quick.map(({ href, icon: Icon, label }) => (
          <li key={label}>
            <Link href={href} className="glass glass-press specular inline-flex min-h-11 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-footnote font-bold text-ink">
              <span className="relative z-[1] grid size-8 place-items-center rounded-full bg-primary-500 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25)]"><Icon className="size-4" aria-hidden /></span>
              <span className="relative z-[1]">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function RevisionPanel({ d }: { d: DashboardData }) {
  const { revision: r } = d;
  return (
    <Card className="min-w-0">
      <CardTitle icon={<CalendarClock className="size-5" />} action={r.dueNow > 0 ? more("/revision", "Queue") : undefined}>Needs revision</CardTitle>
      {r.dueNow === 0 ? (
        <p className="text-callout text-muted">Nothing due. Topics you finish and problems you miss come back here on a spaced schedule.</p>
      ) : (
        <>
          <p className="text-callout text-ink-soft">
            <strong className="font-display text-title-2 font-semibold text-ink">{r.dueNow}</strong> due now{r.overdue > 0 && <span className="text-coral-500"> · {r.overdue} overdue</span>}
          </p>
          <ul className="mt-3 space-y-1">
            {r.topics.map((t) => (
              <li key={t.id}>
                <Link href={`/topics/${t.id}/revise`} className="-mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-1.5 text-callout transition-colors hover:bg-surface-2">
                  <span className="truncate font-semibold">{t.title}</span>
                  <span className="shrink-0 rounded-full bg-coral-100 px-2 py-0.5 text-caption font-bold text-coral-500 dark:bg-coral-500/20">{t.count}</span>
                </Link>
              </li>
            ))}
          </ul>
          <ButtonLink href="/revision" variant="secondary" size="sm" className="mt-4 w-full">Start revising</ButtonLink>
        </>
      )}
    </Card>
  );
}

/** Partner status, their latest real activity and the shared challenges. */
export function PartnerPanel({ d }: { d: DashboardData }) {
  const p = d.partner;
  return (
    <Card className="min-w-0">
      <CardTitle icon={<Users className="size-5" />} action={p ? more("/compare", "Compare") : undefined}>Partner activity</CardTitle>
      {!p ? (
        <EmptyState title="Studying solo for now" action={<ButtonLink href="/settings#group" size="sm">Invite your partner</ButtonLink>}>
          Create an invite link in Settings and send it to your study partner.
        </EmptyState>
      ) : (
        <>
          <div className="flex items-center gap-3 rounded-2xl bg-surface-2/80 p-3">
            <span className="relative">
              <CharacterSvg id={p.avatarId} size={44} mood={p.studying ? "focus" : "idle"} accessory={p.accessory} />
              {p.studying && <span className="absolute -right-0.5 bottom-1 size-3 rounded-full bg-mint-500 ring-2 ring-surface" aria-hidden />}
            </span>
            <div className="min-w-0">
              <p className="truncate font-bold text-ink">{p.name}</p>
              <p className="truncate text-footnote text-muted">{p.studying ? `Studying now${p.studying.goal ? `: ${p.studying.goal}` : ""}` : `Level ${p.level}`}</p>
            </div>
          </div>
          {p.recent.length > 0 ? (
            <ol className="mt-3 space-y-2 border-l border-line pl-3">
              {p.recent.map((r) => (
                <li key={r.key} className="relative text-footnote">
                  <span className="absolute -left-[17px] top-1.5 size-2 rounded-full bg-rival-500" aria-hidden />
                  <span className="text-ink">{r.text}</span> <span className="text-muted">· {r.when}</span>
                </li>
              ))}
            </ol>
          ) : <p className="mt-3 text-footnote text-muted">No activity from {p.name} in the last week.</p>}
        </>
      )}
      {d.challenges.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <p className="mb-2 flex items-center justify-between text-footnote font-bold text-muted">
            <span className="flex items-center gap-1.5"><Swords className="size-4 text-primary-500" aria-hidden />Co-op this week</span>
            <Link href="/challenges" className="text-primary-500 hover:text-primary-700">All</Link>
          </p>
          <ul className="space-y-3">
            {d.challenges.map((c) => (
              <li key={c.id}>
                <p className="text-callout font-bold text-ink">{c.title}</p>
                <ProgressBar value={c.progress} max={c.target} tone="mint" size="sm" className="mt-1.5" label={`${c.title}: ${c.progress} of ${c.target}`} />
                <p className="mt-1 text-caption text-muted">{Math.min(c.progress, c.target)} of {c.target} together · {c.xpReward} XP each</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

export function AchievementsPanel({ d }: { d: DashboardData }) {
  return (
    <Card className="min-w-0">
      <CardTitle icon={<Trophy className="size-5" />} action={more("/achievements", "All")}>Recent achievements</CardTitle>
      {d.achievements.length === 0 ? (
        <p className="text-callout text-muted">Solve your first problem to earn “First steps”.</p>
      ) : (
        <ul className="space-y-2.5">
          {d.achievements.map((a) => (
            <li key={a.key} className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-butter-100 to-primary-50 text-butter-700 shadow-[inset_0_1px_0_rgb(255_255_255/0.8)] dark:from-butter-700/30 dark:to-primary-700/20 dark:text-butter-100">
                <AchievementIcon name={a.icon} className="size-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-callout font-bold text-ink">{a.title}</span>
                <span className="block truncate text-caption text-muted">{a.who}, {a.when}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
