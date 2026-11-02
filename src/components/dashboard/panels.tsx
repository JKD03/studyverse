import Link from "next/link";
import { ArrowRight, CalendarClock, Check, Swords, Target, Trophy, Users } from "lucide-react";
import { CharacterSvg } from "@/components/characters/character-svg";
import { AchievementIcon } from "@/components/icons";
import { ButtonLink, Card, CardTitle, EmptyState, ProgressBar, cn } from "@/components/ui/primitives";
import type { DashboardData } from "./types";

const more = (href: string, label: string) => (
  <Link href={href} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-footnote font-bold text-lav-500 transition-colors hover:bg-lav-100 hover:text-lav-700 dark:hover:bg-lav-700/25">
    {label}<ArrowRight className="size-3.5" aria-hidden />
  </Link>
);

/** Shortcuts as a light row of pills, not another wall of cards. */
export function QuickActions({ d }: { d: DashboardData }) {
  return (
    <nav aria-label="Quick actions" className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0">
      <ul className="flex min-w-max gap-2 sm:min-w-0 sm:flex-wrap">
        {d.quick.map(({ href, icon: Icon, label, meta }) => (
          <li key={label}>
            <Link href={href} className="group flex items-center gap-2.5 rounded-full border border-line bg-surface py-1.5 pl-1.5 pr-4 shadow-[0_1px_2px_rgb(60_40_70/0.05)] transition-[transform,border-color,box-shadow] duration-(--dur-fast) hover:border-lav-300 hover:shadow-soft active:scale-[0.97]">
              <span className="grid size-8 place-items-center rounded-full bg-lav-50 text-lav-500 transition-colors group-hover:bg-pink-100 group-hover:text-pink-500 dark:bg-lav-700/25"><Icon className="size-4" aria-hidden /></span>
              <span className="leading-tight">
                <span className="block text-footnote font-bold text-ink">{label}</span>
                <span className="block text-caption text-muted">{meta}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Today's quests plus what to learn after the hero's "next up". */
export function TodayPanel({ d }: { d: DashboardData }) {
  return (
    <Card>
      <CardTitle icon={<Target className="size-5" />}>Today</CardTitle>
      <ul className="space-y-4">
        {d.quests.map((q) => {
          const done = q.value >= q.target;
          return (
            <li key={q.label}>
              <Link href={q.href} className="group block rounded-xl">
                <span className="flex items-center justify-between gap-3 text-callout">
                  <span className={cn("flex items-center gap-2 font-bold", done ? "text-mint-700 dark:text-mint-300" : "text-ink group-hover:text-pink-500")}>
                    <span className={cn("grid size-5 place-items-center rounded-full border transition-colors", done ? "border-mint-500 bg-mint-500 text-white" : "border-line-strong")}>
                      {done && <Check className="size-3" strokeWidth={3} aria-hidden />}
                    </span>
                    {q.label}
                  </span>
                  <span className="tabular-nums text-footnote text-muted">{Math.min(q.value, q.target)}/{q.target}</span>
                </span>
                <ProgressBar value={q.value} max={q.target} tone={done ? "mint" : "pink"} size="sm" className="mt-2" label={q.label} />
              </Link>
            </li>
          );
        })}
      </ul>
      {d.moreRecs.length > 0 && (
        <div className="mt-6 border-t border-line pt-4">
          <p className="mb-2 text-footnote font-bold text-muted">After that</p>
          <ul className="space-y-1">
            {d.moreRecs.map((t) => (
              <li key={t.id}>
                <Link href={`/topics/${t.id}`} className="group flex items-center justify-between gap-3 rounded-xl px-2 py-1.5 -mx-2 transition-colors hover:bg-surface-2">
                  <span className="min-w-0">
                    <span className="block truncate text-callout font-bold text-ink">{t.title}</span>
                    {t.reason && <span className="block truncate text-caption text-muted">{t.reason}</span>}
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted transition-transform duration-(--dur-fast) group-hover:translate-x-0.5 group-hover:text-pink-500" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

export function TracksPanel({ d }: { d: DashboardData }) {
  return (
    <Card>
      <CardTitle action={more("/roadmap", "Roadmap")}>Learning tracks</CardTitle>
      <ul className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        {d.tracks.map((t) => (
          <li key={t.id}>
            <Link href={`/tracks/${t.id}`} className="group grid grid-cols-[1.75rem_1fr_auto] items-center gap-3 rounded-xl">
              <span className="grid size-7 place-items-center rounded-lg text-[0.72rem] font-extrabold text-[#2d2433]" style={{ background: t.color }}>{t.code}</span>
              <span className="min-w-0">
                <span className="block truncate text-callout font-bold transition-colors group-hover:text-pink-500">{t.title}</span>
                <ProgressBar value={t.done} max={t.total} size="sm" tone="lav" className="mt-1" label={`${t.title}: ${t.done} of ${t.total} topics`} />
              </span>
              <span className="text-caption tabular-nums text-muted">{t.done}/{t.total}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4 text-callout">
        <div>
          <p className="flex justify-between"><span className="font-bold">Problems this week</span><span className="tabular-nums text-muted">{d.week.solved}/{d.week.solvedGoal}</span></p>
          <ProgressBar value={d.week.solved} max={d.week.solvedGoal} tone="lav" size="sm" className="mt-1.5" label="Problems solved this week" />
        </div>
        <div>
          <p className="flex justify-between"><span className="font-bold">Focus minutes</span><span className="tabular-nums text-muted">{d.week.focus}/{d.week.focusGoal}</span></p>
          <ProgressBar value={d.week.focus} max={d.week.focusGoal} tone="sky" size="sm" className="mt-1.5" label="Focus minutes this week" />
        </div>
      </div>
    </Card>
  );
}

export function RevisionPanel({ d }: { d: DashboardData }) {
  const { revision: r } = d;
  return (
    <Card>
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

/** Both of you, side by side: who's studying, this week's split, and the shared challenges. */
export function TogetherPanel({ d }: { d: DashboardData }) {
  const p = d.partner;
  return (
    <Card>
      <CardTitle icon={<Users className="size-5" />} action={p ? more("/compare", "Compare") : undefined}>Together</CardTitle>
      {!p ? (
        <EmptyState title="Studying solo for now" action={<ButtonLink href="/settings#group" size="sm">Invite your partner</ButtonLink>}>
          Create an invite link in Settings and send it to your study partner.
        </EmptyState>
      ) : (
        <>
          <div className="flex items-center gap-3 rounded-2xl bg-surface-2/80 p-3">
            <span className="relative">
              <CharacterSvg id={p.avatarId} size={48} mood={p.studying ? "focus" : "idle"} accessory={p.accessory} />
              {p.studying && <span className="absolute -right-0.5 bottom-1 size-3 rounded-full bg-mint-500 ring-2 ring-surface" aria-hidden />}
            </span>
            <div className="min-w-0">
              <p className="truncate font-bold text-ink">{p.name}</p>
              <p className="truncate text-footnote text-muted">{p.studying ? `Studying now${p.studying.goal ? `: ${p.studying.goal}` : ""}` : `Level ${p.level}`}</p>
            </div>
          </div>
          <div className="mt-4">
            <div className="flex justify-between text-caption font-bold text-muted"><span>You · {d.myWeekXp} XP</span><span>{p.weekXp} XP · {p.name}</span></div>
            <div className="mt-1.5 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-surface-2" role="img"
              aria-label={`XP this week: you ${d.myWeekXp}, ${p.name} ${p.weekXp}`}>
              <div className="rounded-l-full bg-pink-300" style={{ flexGrow: d.myWeekXp || 0.0001 }} />
              <div className="rounded-r-full bg-lav-300" style={{ flexGrow: p.weekXp || 0.0001 }} />
            </div>
            <p className="mt-1.5 text-caption text-muted">
              {d.leads.weekly ? `${d.leads.weekly === "You" ? "You lead" : `${d.leads.weekly} leads`} this week` : "Tied this week"}
 · topic leads {d.leads.myTopics}–{d.leads.partnerTopics}
            </p>
          </div>
        </>
      )}
      {d.challenges.length > 0 && (
        <div className="mt-5 border-t border-line pt-4">
          <p className="mb-2 flex items-center justify-between text-footnote font-bold text-muted">
            <span className="flex items-center gap-1.5"><Swords className="size-4 text-pink-500" aria-hidden />Co-op this week</span>
            <Link href="/challenges" className="text-lav-500 hover:text-lav-700">All</Link>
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
    <Card>
      <CardTitle icon={<Trophy className="size-5" />} action={more("/achievements", "All")}>Recent achievements</CardTitle>
      {d.achievements.length === 0 ? (
        <p className="text-callout text-muted">Solve your first problem to earn “First steps”.</p>
      ) : (
        <ul className="space-y-2.5">
          {d.achievements.map((a) => (
            <li key={a.key} className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-butter-100 to-pink-50 text-butter-700 shadow-[inset_0_1px_0_rgb(255_255_255/0.8)] dark:from-butter-700/30 dark:to-pink-700/20 dark:text-butter-100">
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
