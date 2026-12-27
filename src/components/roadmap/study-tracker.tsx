"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pause, Play } from "lucide-react";
import { studyDays } from "../../../content/roadmap-plan";
import { CharacterSvg } from "@/components/characters/character-svg";
import { Button, Card, cn } from "@/components/ui/primitives";
import { useRewardToast, useToast } from "@/components/ui/toast";
import { useNow } from "@/components/ui/use-now";
import { endSession, startSession } from "@/app/actions/activity";
import { adjustStudyTime } from "@/app/actions/roadmap";
import { SESSION_MIN_MINUTES, TRACKER_SESSION_MINUTES, WEEKDAYS, hoursMinutes, runningSeconds } from "@/lib/study-time";
import type { Person, StudyWeek } from "./types";

/** Bars are drawn on a fixed four-hour scale, so days compare at a glance. */
const FULL_BAR = 240;
const STEP = 15;

type Change = { type: "adjust"; day: number; minutes: number } | { type: "start"; at: string } | { type: "stop" };

function apply(week: StudyWeek, change: Change): StudyWeek {
  if (change.type === "start") return { ...week, running: { id: "", startedAt: change.at, plannedMinutes: TRACKER_SESSION_MINUTES } };
  if (change.type === "stop") return { ...week, running: null };
  return { ...week, minutes: week.minutes.map((m, i) => (i === change.day ? Math.max(0, m + change.minutes) : m)) };
}

/**
 * How long you both studied this week. The timer is an ordinary focus session (timed by the server,
 * the same one the study room shows), and minutes can be added or removed by hand. The goal and the
 * plan follow the day of the week. `compact` is the strip at the top of the plan on phones.
 */
export function StudyTracker({ study, me, partner, compact = false }: { study: StudyWeek; me: Person; partner: Person | null; compact?: boolean }) {
  const [week, change] = useOptimistic(study, apply);
  const [selected, setSelected] = useState<number | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const reward = useRewardToast();
  const router = useRouter();
  const now = useNow(Boolean(week.running || week.partner?.running));

  const today = week.todayIndex;
  const day = compact ? today : selected ?? today;
  const running = runningSeconds(week.running, now);
  const mine = week.minutes.map((m, i) => m * 60 + (i === today ? running : 0));
  const theirs = week.partner && !week.partner.private
    ? week.partner.minutes.map((m, i) => m * 60 + (i === today ? runningSeconds(week.partner!.running, now) : 0)) : null;
  const total = (s: number[]) => s.reduce((a, b) => a + b, 0);

  const plan = studyDays[day];
  const goalLabel = plan.goalLabel.replace(/ /g, "\u00a0");
  const seconds = mine[day];
  const met = seconds >= plan.goalMinutes * 60;
  const live = Boolean(week.running) && day === today;
  const goal = day > today ? `Goal ${goalLabel}`
    : met ? `Goal of ${goalLabel} reached`
    : `${day === today ? `${hoursMinutes(Math.ceil(plan.goalMinutes - seconds / 60) * 60)} to go. ` : ""}Goal ${goalLabel}`;

  const toggle = () => start(async () => {
    if (!week.running) {
      change({ type: "start", at: new Date().toISOString() });
      const r = await startSession(TRACKER_SESSION_MINUTES, "", null);
      if (!r.ok) toast({ kind: "error", title: r.error });
    } else {
      change({ type: "stop" });
      const r = await endSession(week.running.id, "", false);
      if (!r.ok) toast({ kind: "error", title: r.error });
      else if (r.data.status === "completed") reward(r.data, `${r.data.minutes} min of study saved`);
      else toast({ kind: "info", title: "Too short to save", body: `The timer keeps runs of ${SESSION_MIN_MINUTES} minutes or more. You can still add time by hand.` });
    }
    router.refresh();
  });
  const adjust = (minutes: number) => start(async () => {
    change({ type: "adjust", day, minutes });
    const r = await adjustStudyTime(week.days[day], minutes);
    if (!r.ok) toast({ kind: "error", title: r.error });
  });

  const timerButton = (
    <Button size="md" pending={pending && compact} disabled={pending} onClick={toggle}
      className={cn(week.running && "bg-none! bg-rival-700!")}>
      {week.running ? <Pause className="size-4" aria-hidden /> : <Play className="size-4" aria-hidden />}
      {week.running ? "Stop timer" : "Start studying"}
    </Button>
  );
  const clock = (
    <span className="tabular-nums">
      {hoursMinutes(seconds)}{live && <span className="text-[0.6em] text-muted"> {String(seconds % 60).padStart(2, "0")}s</span>}
    </span>
  );
  const goalBar = (
    <div className={cn("well overflow-hidden rounded-full", compact ? "h-2" : "h-3")} role="progressbar" aria-label={`${WEEKDAYS[day]}'s study goal`}
      aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round((seconds / plan.goalMinutes / 60) * 100))}>
      <div className={cn("h-full origin-left rounded-full transition-transform duration-(--dur-progress) ease-out-strong", met ? "bg-mint-500" : "bg-you-500")}
        style={{ transform: `scaleX(${Math.min(1, seconds / plan.goalMinutes / 60)})` }} />
    </div>
  );

  if (compact) {
    return (
      <Card aria-label="Study time" className="flex items-center gap-4 px-4.5! py-3.5!">
        <div className="min-w-0 flex-1">
          <p className="text-caption font-semibold text-muted">{WEEKDAYS[today]}, today</p>
          <p className="font-display text-title-2 font-semibold">{clock}</p>
          <div className="my-1.5">{goalBar}</div>
          <p className="text-caption text-muted">{goal}</p>
          {theirs && partner && <p className="truncate text-caption font-semibold text-rival-700 dark:text-rival-300">{partner.name} {hoursMinutes(theirs[today])}</p>}
        </div>
        {timerButton}
      </Card>
    );
  }

  const partnerLine = !partner || !theirs ? null
    : day > today ? `${WEEKDAYS[day]} hasn’t started for either of you.`
    : day === today ? (week.partner?.running ? `${partner.name} is studying now: ${hoursMinutes(theirs[day])} today.` : `${partner.name} has done ${hoursMinutes(theirs[day])} today.`)
    : `${partner.name} did ${hoursMinutes(theirs[day])} on ${WEEKDAYS[day]}.`;

  return (
    <Card data-testid="study-tracker">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="font-display text-title-3 font-semibold">Study time</h2>
        <span className="text-footnote text-muted">Goal: about 14h a week</span>
      </div>
      <div className="mt-3 flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <p className="text-callout font-semibold">{WEEKDAYS[day]}{day === today && ", today"}</p>
          <p data-testid="study-clock" className="font-display text-[2.25rem] font-semibold leading-tight">{clock}</p>
          <p className="text-footnote text-muted">{goal}</p>
        </div>
        <CharacterSvg id={me.avatarId} accessory={me.accessory} size={72} animated mood={met ? "cheer" : live ? "focus" : "idle"} />
      </div>
      <div className="mt-3">{goalBar}</div>

      {day <= today && (
        <div className="mt-4 flex flex-wrap gap-2">
          {day === today && timerButton}
          <Button variant="secondary" disabled={pending} onClick={() => adjust(STEP)}>Add {STEP} min</Button>
          <Button variant="ghost" disabled={pending || week.minutes[day] <= 0} onClick={() => adjust(-STEP)}>Remove {STEP}</Button>
        </div>
      )}
      <p className="mt-4 text-pretty text-callout text-ink-soft">{plan.plan}</p>

      {partner && (
        <div className="tile mt-4 rounded-[1.25rem] px-3.5 py-3">
          <div className="flex items-end justify-between gap-3 text-footnote">
            <span className="flex min-w-0 items-end gap-2">
              <CharacterSvg id={me.avatarId} accessory={me.accessory} size={34} />
              <span><span className="block font-semibold text-you-700 dark:text-you-300">You</span>{hoursMinutes(total(mine))} this week</span>
            </span>
            <span className="flex min-w-0 items-end gap-2 text-right">
              <span className="min-w-0"><span className="block truncate font-semibold text-rival-700 dark:text-rival-300">{partner.name}</span>{theirs ? `${hoursMinutes(total(theirs))} this week` : "Private"}</span>
              <CharacterSvg id={partner.avatarId} accessory={partner.accessory} size={34} />
            </span>
          </div>
          {theirs && (
            <div aria-hidden className="well mt-2 flex h-2.5 gap-0.5 overflow-hidden rounded-full">
              {total(mine) > 0 && <span className="bg-you-500 transition-[flex-grow] duration-(--dur-progress)" style={{ flexGrow: total(mine) }} />}
              {total(theirs) > 0 && <span className="bg-rival-500 transition-[flex-grow] duration-(--dur-progress)" style={{ flexGrow: total(theirs) }} />}
            </div>
          )}
          <p className="mt-2 text-footnote text-ink-soft">{partnerLine ?? `${partner.name} keeps their study time private.`}</p>
        </div>
      )}

      <div role="group" aria-label="Days this week" className="mt-4 grid grid-cols-7 gap-1">
        {WEEKDAYS.map((name, i) => {
          const on = i === day;
          return (
            <button key={name} type="button" aria-pressed={on} onClick={() => setSelected(i === today ? null : i)}
              aria-label={`${name}: you ${hoursMinutes(mine[i])}${theirs ? `, ${partner!.name} ${hoursMinutes(theirs[i])}` : ""}, goal ${studyDays[i].goalLabel}`}
              className={cn("flex flex-col items-center gap-1.5 rounded-2xl py-2 transition-transform duration-(--dur-fast) active:scale-[0.97]", on ? "drop" : "hover:bg-ink/[0.04] dark:hover:bg-white/6")}>
              <span className="relative flex gap-[3px]">
                <DayBar seconds={mine[i]} className="bg-you-500" />
                {theirs && <DayBar seconds={theirs[i]} className="bg-rival-500" />}
                <span className="absolute -inset-x-1 h-0.5 rounded-full bg-ink" style={{ bottom: `${(studyDays[i].goalMinutes / FULL_BAR) * 100}%` }} />
              </span>
              <span className="text-caption font-semibold">{name.slice(0, 3)}</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2.5 text-caption text-muted">
        {theirs ? `Blue is you, pink is ${partner!.name}. ` : ""}The line is that day’s goal. Study room sessions count too.
        {partner && !week.shared && " Your partner can’t see your time while your study status is hidden in Settings."}
      </p>
    </Card>
  );
}

function DayBar({ seconds, className }: { seconds: number; className: string }) {
  return (
    <span className="well relative block h-21 w-3 overflow-hidden rounded-full">
      <span className={cn("absolute inset-0 origin-bottom rounded-full transition-transform duration-(--dur-progress) ease-out-strong", className)}
        style={{ transform: `translateY(${100 - Math.min(100, (seconds / 60 / FULL_BAR) * 100)}%)` }} />
    </span>
  );
}
