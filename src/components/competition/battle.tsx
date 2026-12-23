"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDown, ArrowUp, Crown, Info, Minus, UserPlus } from "lucide-react";
import { PlayfulPet } from "@/components/characters/playful-pet";
import { AnimatedNumber } from "@/components/ui/animated-number";
import { GlassSegmentedControl } from "@/components/ui/glass";
import { ButtonLink, cn } from "@/components/ui/primitives";
import type { CompetitionPeriod } from "@/lib/theme";
import type { CompetitionData, Competitor } from "@/lib/competition-view";

const COLOR = {
  you: { text: "text-you-500", bar: "bg-you-500", ring: "ring-you-500/40", drop: "from-you-300/50 to-you-300/10", glow: "rgb(64 144 255 / 0.3)" },
  rival: { text: "text-rival-500", bar: "bg-rival-500", ring: "ring-rival-500/40", drop: "from-rival-300/50 to-rival-300/10", glow: "rgb(240 96 164 / 0.26)" },
} as const;

/**
 * The battle: both of you side by side, ranks, competition points, the gap and how it moved.
 * Both periods are computed on the server, so switching is instant and never re-fetches.
 */
export function Battle({ data, defaultPeriod }: { data: CompetitionData; defaultPeriod: CompetitionPeriod }) {
  const [period, setPeriod] = useState<CompetitionPeriod>(defaultPeriod);
  const [me, rival] = data.players;
  const s = (p: Competitor) => (period === "week" ? p.week : p.all);
  const diff = rival ? s(me).points - s(rival).points : 0;
  const leader = !rival || diff === 0 ? null : diff > 0 ? me : rival;
  const nothingYet = rival ? s(me).points === 0 && s(rival).points === 0 : s(me).points === 0;

  return (
    <section aria-labelledby="battle-title" data-testid="battle"
      className="sheet relative overflow-hidden rounded-[var(--radius-hero)] p-5 sm:p-8"
      style={{ background: `var(--light), radial-gradient(55% 80% at 0% 0%, ${COLOR.you.glow}, transparent 72%), ${rival ? `radial-gradient(55% 80% at 100% 0%, ${COLOR.rival.glow}, transparent 72%), ` : ""}var(--sheet-fill)` }}>
      <header className="relative z-[1] flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="battle-title" className="font-display text-title-2 font-semibold text-ink">Your study battle</h2>
          <p className="mt-0.5 text-footnote text-muted" data-testid="battle-range">
            {period === "week"
              ? <>This week · {data.week.label} · {data.week.daysLeft === 1 ? "ends tomorrow" : `${data.week.daysLeft} days left`} <span className="whitespace-nowrap">(weeks reset Monday 00:00 UTC)</span></>
              : "All time · lifetime points, never reset"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Status leader={leader} rival={rival} nothingYet={nothingYet} period={period} />
          <GlassSegmentedControl label="Competition period" size="sm" value={period} onChange={setPeriod}
            options={[{ value: "week", label: "Weekly" }, { value: "all", label: "All-time" }]} />
        </div>
      </header>

      <div className={cn("relative z-[1] mt-6 grid items-center gap-x-3 gap-y-2 sm:gap-x-6", rival ? "grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]" : "grid-cols-1")}>
        <PlayerHead p={me} stats={s(me)} side="you" leading={leader?.id === me.id} period={period} align="start" />
        {rival && (
          <div className="flex flex-col items-center text-center" aria-live="polite" data-testid="battle-diff">
            {diff === 0 ? (
              <span className="font-display text-title-2 font-semibold text-ink-soft">Tied</span>
            ) : (
              <>
                <span className={cn("font-display text-title-2 font-semibold tabular-nums sm:text-title-1", diff > 0 ? COLOR.you.text : COLOR.rival.text)}>
                  {diff > 0 ? "+" : "−"}<AnimatedNumber value={Math.abs(diff)} />
                </span>
                <span className="text-[0.7rem] font-bold leading-tight text-muted sm:text-caption">{diff > 0 ? "ahead" : "behind"}</span>
              </>
            )}
          </div>
        )}
        {rival && <PlayerHead p={rival} stats={s(rival)} side="rival" leading={leader?.id === rival.id} period={period} align="end" />}
      </div>

      {/* Versus table: your value, what it is, their value. Reads the same on a phone and a 21:9 screen. */}
      <dl className="relative z-[1] tile mt-6 divide-y divide-line rounded-[1.375rem] px-4 sm:px-5" data-testid="battle-stats">
        <VsRow label="Problems solved" a={s(me).solved.total} b={rival && s(rival).solved.total}
          ah={`${s(me).solved.easy}E ${s(me).solved.medium}M ${s(me).solved.hard}H`} bh={rival && `${s(rival).solved.easy}E ${s(rival).solved.medium}M ${s(rival).solved.hard}H`} />
        <VsRow label="Test accuracy" a={s(me).accuracy.pct} b={rival && s(rival).accuracy.pct} unit="%"
          ah={s(me).accuracy.total ? `${s(me).accuracy.correct}/${s(me).accuracy.total}` : "no tests"} bh={rival && (s(rival).accuracy.total ? `${s(rival).accuracy.correct}/${s(rival).accuracy.total}` : "no tests")} />
        <VsRow label="Current streak" a={me.streak} b={rival?.streak} unit="d" ah={`best ${me.bestStreak}`} bh={rival && `best ${rival.bestStreak}`} />
        <VsRow label="Roadmap" a={me.roadmapPct} b={rival?.roadmapPct} unit="%" ah={`level ${me.level}`} bh={rival && `level ${rival.level}`} />
      </dl>

      {rival ? (
        <TugBar me={me} rival={rival} a={s(me).points} b={s(rival).points} />
      ) : (
        <div className="relative z-[1] mt-6 flex flex-wrap items-center justify-between gap-3 tile rounded-[1.375rem] p-4">
          <p className="text-callout text-ink-soft"><strong className="text-ink">No one to battle yet.</strong> Invite your study partner and the scoreboard starts the moment they join.</p>
          <ButtonLink href="/settings#group" size="sm"><UserPlus className="size-4" aria-hidden /> Invite partner</ButtonLink>
        </div>
      )}

      <footer className="relative z-[1] mt-4 flex flex-wrap items-center justify-between gap-2 text-caption text-muted">
        <span>{data.lastPoints ? <>Last points {data.lastPoints.ago} · {data.lastPoints.who}</> : "No points scored yet"}</span>
        <Link href="/leaderboard#scoring" className="inline-flex items-center gap-1 font-bold text-primary-500 hover:text-primary-700">
          <Info className="size-3.5" aria-hidden /> How points work
        </Link>
      </footer>
    </section>
  );
}

function Status({ leader, rival, nothingYet, period }: { leader: Competitor | null; rival?: Competitor; nothingYet: boolean; period: CompetitionPeriod }) {
  if (!rival) return null;
  const text = nothingYet ? (period === "week" ? "No points yet this week" : "No points yet")
    : !leader ? "Neck and neck" : leader.isMe ? "You're leading" : `${leader.name} is leading`;
  return (
    <span data-testid="battle-status"
      className={cn("rounded-full px-3 py-1.5 text-caption font-semibold", !leader || nothingYet ? "bg-surface-2 text-ink-soft" : leader.isMe ? "bg-you-500/12 text-you-700 dark:text-you-300" : "bg-rival-500/12 text-rival-700 dark:text-rival-300")}>
      {text}
    </span>
  );
}

function PlayerHead({ p, stats, side, leading, period, align }: {
  p: Competitor; stats: Competitor["week"]; side: "you" | "rival"; leading: boolean; period: CompetitionPeriod; align: "start" | "end";
}) {
  const c = COLOR[side];
  const move = period === "week" ? p.lastWeekRank - stats.rank : 0;
  return (
    <div className={cn("flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center sm:gap-3", align === "end" ? "items-end text-right sm:flex-row-reverse" : "items-start text-left")} data-testid={`player-${side}`}>
      <span className={cn("relative grid size-14 shrink-0 place-items-center rounded-full bg-gradient-to-b shadow-[var(--bevel),var(--drop-shadow)] sm:size-20", c.drop, leading && cn("ring-3", c.ring))}>
        <PlayfulPet id={p.avatarId} size={66} accessory={p.accessory} mood={leading ? "happy" : "idle"} label={p.isMe ? "Cheer yourself on" : `Wave at ${p.name}`} />
        {leading && <span className={cn("drop absolute -top-1.5 grid size-7 place-items-center rounded-full", align === "end" ? "-left-1" : "-right-1")} title="Leading"><Crown className={cn("bob size-4", c.text)} aria-label="Leading" /></span>}
      </span>
      <div className="min-w-0 max-w-full">
        <p className="truncate text-callout font-semibold text-ink">{p.isMe ? "You" : p.name}</p>
        <p className={cn("flex items-center gap-1.5 text-caption text-muted", align === "end" && "justify-end")}>
          <span className={cn("font-bold", c.text)} data-testid={`rank-${side}`}>#{stats.rank}</span>
          {period === "week" && (
            <span className="inline-flex items-center gap-0.5" title={move === 0 ? "Same rank as last week" : `Rank ${move > 0 ? "up" : "down"} from #${p.lastWeekRank} last week`}>
              {move > 0 ? <><ArrowUp className="size-3 text-mint-500" aria-hidden /><span className="sr-only">up </span>from #{p.lastWeekRank}</>
                : move < 0 ? <><ArrowDown className="size-3 text-coral-500" aria-hidden /><span className="sr-only">down </span>from #{p.lastWeekRank}</>
                : <><Minus className="size-3" aria-hidden /><span className="sr-only">same as last week</span></>}
            </span>
          )}
        </p>
        <p className="mt-1 font-display text-title-1 font-semibold leading-none tabular-nums text-ink sm:text-display" data-testid={`points-${side}`}>
          <AnimatedNumber value={stats.points} />
          <span className="ml-1 align-middle font-sans text-caption font-bold text-muted sm:text-footnote">pts</span>
        </p>
      </div>
    </div>
  );
}

/** One comparison row. The better value is set in its player's colour; text stays readable ink. */
function VsRow({ label, a, b, unit = "", ah, bh }: { label: string; a: number | null; b?: number | null; unit?: string; ah: string; bh?: string }) {
  const versus = b !== undefined;
  const fmt = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${v}${unit}`);
  const better = versus && a !== null && b !== null && a !== b ? (a > b! ? "a" : "b") : null;
  return (
    <div className={cn("grid items-center gap-2 py-2.5", versus ? "grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]" : "grid-cols-[auto_minmax(0,1fr)]")}>
      <dd className="min-w-0">
        <span className={cn("block font-bold tabular-nums", better === "a" ? COLOR.you.text : "text-ink")}>{fmt(a)}</span>
        <span className="block truncate text-[0.7rem] text-muted">{ah}</span>
      </dd>
      <dt className={cn("text-caption font-medium text-muted", versus ? "text-center" : "order-first pr-4")}>{label}</dt>
      {versus && (
        <dd className="min-w-0 text-right">
          <span className={cn("block font-bold tabular-nums", better === "b" ? COLOR.rival.text : "text-ink")}>{fmt(b)}</span>
          <span className="block truncate text-[0.7rem] text-muted">{bh}</span>
        </dd>
      )}
    </div>
  );
}

/** The share of the combined points each of you holds. Equal split when nobody has scored. */
function TugBar({ me, rival, a, b }: { me: Competitor; rival: Competitor; a: number; b: number }) {
  const total = a + b;
  const share = total ? (a / total) * 100 : 50;
  return (
    <div className="relative z-[1] mt-6">
      <div className="well tug flex h-4.5 gap-0.5 overflow-hidden rounded-full p-[3px]" role="img"
        aria-label={total ? `You hold ${Math.round(share)}% of the points, ${rival.name} ${100 - Math.round(share)}%` : "No points scored yet"}>
        <span className="rounded-l-full rounded-r-[4px] bg-gradient-to-b from-[#6aa8f8] to-you-500 shadow-[inset_0_1px_0.5px_rgb(255_255_255/0.6)] transition-[flex-grow] duration-(--dur-progress) ease-out-strong" style={{ flexGrow: total ? a : 1 }} />
        <span className="rounded-l-[4px] rounded-r-full bg-gradient-to-b from-[#f08fbd] to-rival-500 shadow-[inset_0_1px_0.5px_rgb(255_255_255/0.6)] transition-[flex-grow] duration-(--dur-progress) ease-out-strong" style={{ flexGrow: total ? b : 1 }} />
      </div>
      <div className="mt-2 flex justify-between text-caption font-semibold text-muted">
        <span>{me.isMe ? "You" : me.name} {total ? `${Math.round(share)}%` : ""}</span>
        <span>{total ? `${100 - Math.round(share)}%` : ""} {rival.name}</span>
      </div>
    </div>
  );
}
