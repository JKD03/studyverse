"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { Check, ExternalLink } from "lucide-react";
import { planGuide, planStrands } from "../../../content/roadmap-plan";
import { TickBox } from "@/app/(app)/topics/[topicId]/practice/quick-log";
import { setRoadmapTick } from "@/app/actions/roadmap";
import { updatePreferences } from "@/app/actions/activity";
import { CharacterSvg } from "@/components/characters/character-svg";
import { GlassSegmentedControl } from "@/components/ui/glass";
import { Button, Card, cn } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { PLAN_WEEKS, isPlanDate, weekDates, type planPosition } from "@/lib/plan-dates";
import type { PlanTaskView, PlanWeekView } from "@/lib/roadmap";
import { StudyTracker } from "./study-tracker";
import type { Person, StudyWeek } from "./types";

type Position = ReturnType<typeof planPosition>;
type StopState = "done" | "now" | "next";

export interface PlanViewProps {
  today: string;
  start: string | null;
  position: Position;
  weeks: PlanWeekView[];
  me: Person;
  partner: (Person & { position: Position }) | null;
  study: StudyWeek;
}

/** The 12-week plan: a trail your pets walk, the chosen week's tasks, study time and a pocket guide. */
export function PlanView({ today, start, position, weeks: saved, me, partner, study }: PlanViewProps) {
  const [weeks, tick] = useOptimistic(saved, (state, { id, done }: { id: string; done: boolean }) =>
    state.map((w) => ({ ...w, tasks: w.tasks.map((t) => (t.id === id ? { ...t, done } : t)) })));
  const [selected, setSelected] = useState(position.week ?? 1);
  const [, startTransition] = useTransition();
  const toast = useToast();

  const toggle = (task: PlanTaskView) => startTransition(async () => {
    tick({ id: task.id, done: !task.done });
    const r = await setRoadmapTick(task.id, !task.done);
    if (!r.ok) toast({ kind: "error", title: r.error });
  });

  const tasks = weeks.flatMap((w) => w.tasks);
  const done = tasks.filter((t) => t.done).length;
  const percent = Math.round((done / tasks.length) * 100);
  const stateOf = (w: PlanWeekView): StopState => (w.tasks.every((t) => t.done) ? "done" : w.number === position.week ? "now" : "next");
  const week = weeks[selected - 1];
  const partnerNote = !partner ? null
    : partner.position.status === "unset" ? `${partner.name} hasn’t picked a start date`
    : partner.position.status === "finished" ? `${partner.name} has reached the finish`
    : partner.position.status === "upcoming" ? `${partner.name} starts soon`
    : `${partner.name} is on week ${partner.position.week}`;
  const trail: TrailProps = { weeks, start, position, selected, onSelect: setSelected, stateOf, me, partner };

  return (
    <div className="@container space-y-5">
      <div className="@4xl:hidden"><StudyTracker compact study={study} me={me} partner={partner} /></div>

      <Card aria-label="Twelve-week trail" className="rounded-[var(--radius-hero)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-title-2 font-semibold">{percent}% of the way there</h2>
            <p className="mt-0.5 text-callout text-muted" data-testid="plan-count">{done} of {tasks.length} tasks done. Pick any stop to look inside.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {partner && (
              <span className="tile flex items-center gap-2 rounded-full py-1.5 pl-2 pr-3.5 text-footnote font-semibold">
                <CharacterSvg id={partner.avatarId} accessory={partner.accessory} size={28} />{partnerNote}
              </span>
            )}
            <StartDate key={start} start={start} today={today} />
          </div>
        </div>
        <WideTrail {...trail} />
        <TallTrail {...trail} onToggle={toggle} />
      </Card>

      <div className="grid items-start gap-5 @4xl:grid-cols-[3fr_2fr]">
        <div className="min-w-0 space-y-5">
          <Card className="hidden @4xl:block" data-testid="plan-week">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <h2 className="font-display text-title-2 font-semibold">Week {week.number}: {week.title}</h2>
              {start && <span className="text-callout text-muted">{weekDates(start, week.number)}</span>}
            </div>
            <p className="mb-3 mt-1 text-muted">{week.focus}</p>
            <TaskList tasks={week.tasks} onToggle={toggle} />
            <p className="mt-3 text-footnote text-muted">Problem tasks fill in by themselves as you solve them in Striver’s sheet. Tick the others yourself.</p>
          </Card>
          <Overlap week={position.week} />
        </div>
        <StudyTracker study={study} me={me} partner={partner} />
      </div>
      <PocketGuide />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Start date
// ---------------------------------------------------------------------------
function StartDate({ start, today }: { start: string | null; today: string }) {
  const [value, setValue] = useState(start ?? "");
  const [pending, begin] = useTransition();
  const toast = useToast();
  const save = (day: string) => begin(async () => {
    const r = await updatePreferences({ planStart: day });
    if (!r.ok) { toast({ kind: "error", title: r.error }); setValue(start ?? ""); }
  });
  return (
    <>
      {!start && <Button size="sm" pending={pending} onClick={() => { setValue(today); save(today); }}>Start today</Button>}
      <label className="drop flex items-center gap-2 rounded-full py-1.5 pl-4 pr-2 text-footnote font-semibold">
        {start ? (start > today ? "Starts" : "Started") : "Or pick a day"}
        <input type="date" value={value} disabled={pending} onChange={(e) => {
          setValue(e.target.value);
          // Typing a year passes through 0002, 0020 and so on; only save a real date.
          if (isPlanDate(e.target.value) && e.target.value !== start) save(e.target.value);
        }} className="well rounded-full px-3 py-1.5 font-semibold text-ink disabled:opacity-60 dark:[color-scheme:dark]" />
      </label>
    </>
  );
}

// ---------------------------------------------------------------------------
// Trail
// ---------------------------------------------------------------------------
interface TrailProps {
  weeks: PlanWeekView[]; start: string | null; position: Position; selected: number; onSelect: (week: number) => void;
  stateOf: (w: PlanWeekView) => StopState; me: Person; partner: PlanViewProps["partner"];
}

// Two rows of six; the second runs back the other way. Percentages of the trail's box.
const X = [8.333, 25, 41.667, 58.333, 75, 91.667];
const STOPS: [x: number, y: number][] = [
  ...[34, 24, 36, 25, 35, 27].map((y, i): [number, number] => [X[i], y]),
  ...[75, 66, 77, 67, 76, 68].map((y, i): [number, number] => [X[5 - i], y]),
];
const SEGMENTS = STOPS.map(([x, y], i) => {
  const [cx, cy] = [x * 10, y * 3.8];
  if (i === 0) return `M${cx} ${cy}`;
  const [px, py] = [STOPS[i - 1][0] * 10, STOPS[i - 1][1] * 3.8];
  // The turn between the rows swings out to the right edge.
  if (i === 6) return `C1000 ${py + 10} 1000 ${cy - 10} ${cx} ${cy}`;
  const mid = (px + cx) / 2;
  return `C${mid} ${py} ${mid} ${cy} ${cx} ${cy}`;
});
const pathTo = (week: number) => SEGMENTS.slice(0, week).join(" ");

const dotClass: Record<StopState, string> = {
  now: "accent-fill",
  done: "bg-linear-to-b from-mint-100 to-mint-300 text-mint-700",
  next: "drop text-ink-soft",
};
const stopLabel = (w: PlanWeekView, state: StopState, current: boolean) =>
  `Week ${w.number}: ${w.title}${state === "done" ? ", done" : ""}${current ? ", this week" : ""}`;

function Dot({ week, state, selected, className }: { week: number; state: StopState; selected: boolean; className?: string }) {
  return (
    <span className={cn("relative grid shrink-0 place-items-center rounded-full font-display font-semibold", dotClass[state], className)}>
      {selected && <span className="absolute -inset-1.5 rounded-full ring-3 ring-you-300" aria-hidden />}
      {state === "done" ? <Check className="size-6" strokeWidth={3} aria-hidden /> : week}
    </span>
  );
}

function WideTrail({ weeks, position, selected, onSelect, stateOf, me, partner }: TrailProps) {
  const mine = position.week;
  const theirs = partner?.position.week ?? null;
  const together = mine !== null && mine === theirs;
  const pet = (who: Person, week: number, size: number, label: string, shift: number) => (
    <span className="pointer-events-none absolute" style={{ left: `${STOPS[week - 1][0]}%`, top: `calc(${STOPS[week - 1][1]}% - ${size + 24}px)`, marginLeft: shift - size / 2 }}>
      <CharacterSvg id={who.avatarId} accessory={who.accessory} size={size} animated title={label} />
    </span>
  );
  return (
    <div className="relative mt-1.5 hidden h-95 @4xl:block" data-testid="trail">
      <svg aria-hidden viewBox="0 0 1000 380" preserveAspectRatio="none" fill="none" strokeLinecap="round" className="absolute inset-0 size-full">
        <path d={pathTo(12)} stroke="var(--sv-border)" strokeWidth="16" vectorEffect="non-scaling-stroke" />
        <path d={pathTo(12)} stroke="var(--sv-surface)" strokeWidth="10" vectorEffect="non-scaling-stroke" />
        {mine !== null && mine > 1 && <path d={pathTo(mine)} stroke="var(--color-mint-300)" strokeWidth="10" vectorEffect="non-scaling-stroke" />}
      </svg>
      {weeks.map((w, i) => (
        <button key={w.number} type="button" onClick={() => onSelect(w.number)} aria-pressed={selected === w.number} aria-label={stopLabel(w, stateOf(w), mine === w.number)}
          className="group absolute -ml-17.5 -mt-7 flex w-35 flex-col items-center gap-2 rounded-3xl text-center" style={{ left: `${STOPS[i][0]}%`, top: `${STOPS[i][1]}%` }}>
          <Dot week={w.number} state={stateOf(w)} selected={selected === w.number} className="size-14 text-xl transition-transform duration-(--dur-fast) ease-out group-hover:scale-105 group-active:scale-95" />
          <span className="text-footnote font-semibold leading-tight text-ink">{w.title}</span>
        </button>
      ))}
      {partner && theirs !== null && pet(partner, theirs, 62, `${partner.name} is here`, together ? 40 : 0)}
      {mine !== null && pet(me, mine, 82, "You are here", together ? -26 : 0)}
    </div>
  );
}

function TallTrail({ weeks, start, position, selected, onSelect, stateOf, me, partner, onToggle }: TrailProps & { onToggle: (t: PlanTaskView) => void }) {
  return (
    <ol className="mt-5 @4xl:hidden">
      {weeks.map((w, i) => {
        const state = stateOf(w);
        const open = selected === w.number;
        const current = position.week === w.number;
        return (
          <li key={w.number} className="relative pb-4 last:pb-0">
            {i < weeks.length - 1 && <span aria-hidden className={cn("absolute bottom-0 left-4.5 top-6 w-2", position.week !== null && w.number < position.week ? "bg-mint-300" : "well")} />}
            <button type="button" aria-expanded={open} aria-label={stopLabel(w, state, current)} onClick={() => onSelect(w.number)} className="relative flex min-h-11 w-full items-center gap-3.5 rounded-2xl text-left">
              <Dot week={w.number} state={state} selected={open} className="size-11 text-lg" />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug">{w.title}</span>
                {(current || start) && <span className="block text-footnote text-muted">{[current && position.status === "active" && "This week", start && weekDates(start, w.number)].filter(Boolean).join(", ")}</span>}
              </span>
              {partner?.position.week === w.number && <CharacterSvg id={partner.avatarId} accessory={partner.accessory} size={44} animated title={`${partner.name} is here`} />}
              {current && <CharacterSvg id={me.avatarId} accessory={me.accessory} size={56} animated title="You are here" />}
            </button>
            {open && (
              <div className="tile relative ml-14.5 mt-2.5 rounded-[1.375rem] px-4 pb-2 pt-3">
                <p className="mb-1 text-footnote text-muted">{w.focus}</p>
                <TaskList tasks={w.tasks} onToggle={onToggle} />
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

// ---------------------------------------------------------------------------
// Tasks
// ---------------------------------------------------------------------------
function TaskList({ tasks, onToggle }: { tasks: PlanTaskView[]; onToggle: (t: PlanTaskView) => void }) {
  return (
    <ul className="divide-y divide-line border-t border-line">
      {tasks.map((t) => {
        const text = <span className={cn("text-pretty", t.done ? "text-muted line-through decoration-muted/50" : "font-medium")}>{t.text}</span>;
        return (
          <li key={t.id} className="flex flex-col items-start gap-x-3.5 gap-y-2 py-3 @2xl:flex-row">
            {t.problems ? (
              <div className="flex min-w-0 flex-1 gap-3.5">
                <Pie value={t.problems.got / t.problems.required} done={t.done} />
                <div>{text}<p className="mt-0.5 text-footnote text-muted">{t.problems.got} of {t.problems.required} solved. Needs {t.problems.needs}.</p></div>
              </div>
            ) : (
              <button type="button" role="checkbox" aria-checked={t.done} onClick={() => onToggle(t)} className="flex min-h-7 min-w-0 flex-1 items-start gap-3.5 text-left">
                <span className="mt-px"><TickBox on={t.done} /></span>{text}
              </button>
            )}
            {t.link && (
              <Link href={t.link.href} className={cn("ml-9 shrink-0 rounded-full px-3 py-1 text-footnote font-semibold transition-[filter] hover:brightness-95 @2xl:ml-0 @2xl:max-w-[42%]",
                t.problems ? "bg-you-300/28 text-you-700 dark:text-you-300" : "bg-secondary-300/25 text-secondary-700 dark:text-secondary-200")}>{t.link.label}</Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** How much of a problem task is solved. The text beside it says the same in words. */
function Pie({ value, done }: { value: number; done: boolean }) {
  if (done) return <span aria-hidden className="mt-px grid size-[1.375rem] shrink-0 place-items-center rounded-full bg-mint-500 text-white"><Check className="size-3.5" strokeWidth={3} /></span>;
  return (
    <span aria-hidden className="mt-px size-[1.375rem] shrink-0 rounded-full"
      style={{ background: `radial-gradient(circle, var(--sv-surface) 52%, transparent 54%), conic-gradient(var(--color-you-500) ${value * 100}%, var(--sv-border-strong) 0)` }} />
  );
}

// ---------------------------------------------------------------------------
// Overlap and guide
// ---------------------------------------------------------------------------
function Overlap({ week }: { week: number | null }) {
  const row = "grid grid-cols-[8.5rem_minmax(0,1fr)] items-center gap-2.5 @2xl:grid-cols-[10rem_minmax(0,1fr)]";
  return (
    <Card>
      <h2 className="mb-3 font-display text-title-3 font-semibold">What overlaps when</h2>
      <ul className="space-y-2.5">
        {planStrands.map((s) => (
          <li key={s.name} className={cn(row, "text-footnote")}>
            <span>{s.name}<span className="sr-only">: weeks {s.from} to {s.to}</span></span>
            <span aria-hidden className="well relative block h-4 rounded-full">
              <span className="absolute inset-y-0 rounded-full" style={{ left: `${((s.from - 1) / PLAN_WEEKS) * 100}%`, width: `${((s.to - s.from + 1) / PLAN_WEEKS) * 100}%`, background: s.color }} />
              {week !== null && <span className="absolute -inset-y-1 w-0.5 rounded-full bg-ink" style={{ left: `${((week - 0.5) / PLAN_WEEKS) * 100}%` }} />}
            </span>
          </li>
        ))}
      </ul>
      <div aria-hidden className={cn(row, "mt-2 text-caption text-muted")}>
        <span>Week</span>
        <span className="grid grid-cols-12 text-center">{Array.from({ length: PLAN_WEEKS }, (_, i) => <span key={i} className={cn(week === i + 1 && "font-bold text-ink")}>{i + 1}</span>)}</span>
      </div>
    </Card>
  );
}

const GUIDE: { value: keyof typeof planGuide; short: string; label: string }[] = [
  { value: "rounds", short: "Rounds", label: "What a loop tests" },
  { value: "tips", short: "Tips", label: "What decides offers" },
  { value: "resources", short: "Resources", label: "One resource each" },
];

function PocketGuide() {
  const [tab, setTab] = useState<keyof typeof planGuide>("rounds");
  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-title-2 font-semibold">Pocket guide</h2>
        <GlassSegmentedControl label="Pocket guide" value={tab} onChange={setTab}
          options={GUIDE.map((g) => ({ value: g.value, label: <><span className="@2xl:hidden">{g.short}</span><span className="hidden @2xl:inline">{g.label}</span></> }))} />
      </div>
      <ul className="grid gap-3 @2xl:grid-cols-2 @4xl:grid-cols-3">
        {planGuide[tab].map((g) => (
          <li key={g.title} className="tile rounded-[1.375rem] p-4">
            <h3 className="mb-1 font-semibold">
              {g.url ? <a href={g.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-secondary-500 hover:underline">{g.title}<ExternalLink className="size-3.5 shrink-0" aria-hidden /></a> : g.title}
            </h3>
            <p className="text-pretty text-callout text-muted">{g.body}</p>
          </li>
        ))}
      </ul>
    </Card>
  );
}
