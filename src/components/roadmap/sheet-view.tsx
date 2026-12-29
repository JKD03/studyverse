"use client";

import { useDeferredValue, useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { ChevronDown, Dices, ExternalLink, Search } from "lucide-react";
import { QuickLog, TickBox } from "@/app/(app)/topics/[topicId]/practice/quick-log";
import { setRoadmapTick } from "@/app/actions/roadmap";
import { CharacterSvg } from "@/components/characters/character-svg";
import { GlassSegmentedControl } from "@/components/ui/glass";
import { Badge, Button, Card, DifficultyBadge, ProgressRing, cn } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { prefersReducedMotion } from "@/lib/motion";
import type { SheetGroupView, SheetRowView, SheetSectionView, SheetView } from "@/lib/roadmap";
import type { Person } from "./types";

type Level = "all" | "easy" | "medium" | "hard";
const LEVELS = ["easy", "medium", "hard"] as const;
const LEVEL_FILL = { easy: "bg-mint-500", medium: "bg-butter-500", hard: "bg-coral-500" } as const;
const title = (s: string) => s[0].toUpperCase() + s.slice(1);

export interface SheetViewProps {
  sheet: SheetView;
  me: Person;
  partner: (Person & { got: number }) | null;
  initial: string;
  /** Section ids from the current plan week onwards: what "Keep going" picks from. */
  order: string[];
}

const groupKey = (section: SheetSectionView, index: number) => `${section.id}-${index}`;
/** The first part with something left to do. */
const firstOpen = (s: SheetSectionView) => groupKey(s, Math.max(0, s.groups.findIndex((g) => g.done < g.rows.length)));

/** Striver's A2Z sheet: any problems you like, with a set number at each level completing a section. */
export function A2ZSheet({ sheet, me, partner, initial, order }: SheetViewProps) {
  const { sections } = sheet;
  const [selected, setSelected] = useState(initial);
  const [open, setOpen] = useState<Record<string, boolean>>(() => ({ [firstOpen(sections.find((s) => s.id === initial)!)]: true }));
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState<Level>("all");
  const [hideDone, setHideDone] = useState(false);
  const [target, setTarget] = useState<{ key: string } | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [lessons, tickLesson] = useOptimistic({} as Record<string, boolean>, (state, { id, done }: { id: string; done: boolean }) => ({ ...state, [id]: done }));
  const [, start] = useTransition();
  const toast = useToast();

  const section = sections.find((s) => s.id === selected)!;
  const needle = useDeferredValue(query).trim().toLowerCase();
  const isDone = (r: SheetRowView) => (r.lessonId ? lessons[r.lessonId] ?? r.done : r.done);

  const pick = (id: string) => {
    const s = sections.find((x) => x.id === id)!;
    setSelected(id);
    setQuery("");
    setOpen((o) => (s.groups.some((_, i) => o[groupKey(s, i)]) ? o : { ...o, [firstOpen(s)]: true }));
  };
  // On phones the section list sits under the open section, so bring that back into view.
  const pickBelow = (id: string) => {
    pick(id);
    panel.current?.scrollIntoView({ block: "start", behavior: prefersReducedMotion() ? "auto" : "smooth" });
  };
  const goTo = (s: SheetSectionView, groupIndex: number, row: SheetRowView) => {
    setSelected(s.id);
    setQuery("");
    if (level !== "all" && level !== row.level) setLevel("all");
    setOpen((o) => ({ ...o, [groupKey(s, groupIndex)]: true }));
    setTarget({ key: row.key });
  };
  // Scroll to the row and move focus there, once any search results have made way for its section.
  useEffect(() => {
    if (!target || needle) return;
    const el = document.getElementById(target.key);
    el?.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    el?.focus({ preventScroll: true });
  }, [target, needle]);

  const unsolved = (list: SheetSectionView[], ok: (s: SheetSectionView, r: SheetRowView) => boolean) =>
    list.flatMap((s) => s.groups.flatMap((g, i) => g.rows.filter((r) => r.problemId && !r.done && ok(s, r)).map((r) => ({ s, i, r }))));
  const inOrder = order.map((id) => sections.find((s) => s.id === id)!);
  const next = unsolved(inOrder.filter((s) => !s.complete), (s, r) => {
    const l = LEVELS.indexOf(r.level as (typeof LEVELS)[number]);
    return !!s.need && s.solved[l] < s.need[l];
  })[0] ?? unsolved(inOrder, () => true)[0];
  const surprise = () => {
    // A problem can appear in several sections. Give each unsolved id one chance.
    const candidates = unsolved(sections, (_, r) => level === "all" || r.level === level);
    const pool = [...new Map(candidates.map((entry) => [entry.r.problemId, entry])).values()];
    const choice = pool[Math.floor(Math.random() * pool.length)];
    if (choice) goTo(choice.s, choice.i, choice.r);
    else toast({ kind: "success", title: "Nothing left to surprise you with", body: "You’ve solved every problem at this level." });
  };

  const toggleLesson = (row: SheetRowView) => start(async () => {
    const done = !isDone(row);
    tickLesson({ id: row.lessonId!, done });
    const r = await setRoadmapTick(row.lessonId!, done);
    if (!r.ok) toast({ kind: "error", title: r.error });
  });

  const visible = (needle ? sections : [section]).flatMap((s) => s.groups.map((g, i) => ({
    s, g, i, rows: g.rows.filter((r) => (level === "all" || r.level === level) && (!hideDone || !isDone(r)) && (!needle || r.title.toLowerCase().includes(needle))),
  }))).filter((x) => x.rows.length > 0);
  const found = visible.reduce((n, x) => n + x.rows.length, 0);
  const rows = sections.reduce((n, s) => n + s.groups.reduce((m, g) => m + g.rows.length, 0), 0);

  return (
    <div className="@container space-y-5">
      <Card aria-label="Sheet progress" className="flex flex-wrap items-center gap-x-7 gap-y-5 rounded-[var(--radius-hero)]">
        <div className="flex items-center gap-4.5">
          <ProgressRing value={(sheet.got / sheet.required) * 100} size={104} stroke={10} color="var(--color-you-500)" label={`${sheet.got} of ${sheet.required} needed problems solved`}>
            <CharacterSvg id={me.avatarId} accessory={me.accessory} size={64} animated />
          </ProgressRing>
          <div>
            <p className="font-display text-display font-semibold" data-testid="sheet-got">{sheet.got}<span className="text-title-3 text-muted"> of {sheet.required} needed</span></p>
            <p className="mt-1 text-callout text-muted">{sheet.complete} of {sheet.completable} sections complete<br />{sheet.solved} solved in all</p>
          </div>
        </div>
        <div className="min-w-45 flex-1 space-y-2">
          {LEVELS.map((l, i) => (
            <div key={l} className="grid grid-cols-[3.75rem_minmax(0,1fr)_4rem] items-center gap-2.5 text-footnote font-semibold">
              <span>{title(l)}</span>
              <Bar value={sheet.gotByLevel[i] / sheet.needByLevel[i]} className={LEVEL_FILL[l]} size="h-2.5" />
              <span className="text-right font-medium tabular-nums text-muted">{sheet.gotByLevel[i]} of {sheet.needByLevel[i]}</span>
            </div>
          ))}
        </div>
        {partner && (
          <div className="min-w-45 flex-1">
            <div className="flex items-end justify-between gap-3 text-footnote font-semibold">
              <span className="flex items-end gap-1.5 text-you-700 dark:text-you-300"><CharacterSvg id={me.avatarId} accessory={me.accessory} size={32} />You {sheet.got}</span>
              <span className="flex min-w-0 items-end gap-1.5 text-rival-700 dark:text-rival-300">{partner.got} <span className="truncate">{partner.name}</span><CharacterSvg id={partner.avatarId} accessory={partner.accessory} size={32} /></span>
            </div>
            <div aria-hidden className="well mt-2 flex h-3 gap-0.5 overflow-hidden rounded-full">
              {sheet.got > 0 && <span className="bg-you-500" style={{ flexGrow: sheet.got }} />}
              {partner.got > 0 && <span className="bg-rival-500" style={{ flexGrow: partner.got }} />}
            </div>
          </div>
        )}
        {next && <Button onClick={() => goTo(next.s, next.i, next.r)}>Keep going</Button>}
      </Card>

      <div className="flex flex-wrap items-center gap-2.5">
        <label className="drop flex h-11 min-w-60 flex-1 items-center gap-2.5 rounded-full px-4.5 focus-within:ring-2 focus-within:ring-ring">
          <Search className="size-4.5 shrink-0 text-muted" aria-hidden />
          <span className="sr-only">Search the sheet</span>
          <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setTarget(null); }} placeholder={`Search all ${rows} steps`} autoComplete="off" spellCheck={false}
            className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-muted max-sm:text-base" />
        </label>
        <GlassSegmentedControl label="Level" value={level} onChange={setLevel} options={[{ value: "all", label: "All" }, ...LEVELS.map((l) => ({ value: l, label: title(l) }))]} />
        <Button variant={hideDone ? "soft" : "secondary"} aria-pressed={hideDone} onClick={() => setHideDone((h) => !h)}>Hide solved</Button>
        <Button variant="secondary" onClick={surprise}><Dices className="size-4.5 text-primary-500" aria-hidden />Surprise me</Button>
      </div>

      <div className="grid items-start gap-5 @4xl:grid-cols-[18.5rem_minmax(0,1fr)]">
        <nav aria-label="Sheet sections" className="sheet hidden rounded-[var(--radius-card)] p-3 @4xl:block">
          <SectionList sections={sections} selected={needle ? null : selected} onPick={pick} />
        </nav>
        <div ref={panel} className="min-w-0 scroll-mt-20 space-y-4">
          <Card data-testid="sheet-panel">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3">
              <h2 className="font-display text-title-2 font-semibold">{needle ? "Search results" : section.name}</h2>
              <p className="text-callout text-muted" aria-live="polite">{needle ? `${found} found` : `${section.when}, ${section.problems} problems to choose from`}</p>
            </div>
            {!needle && <SectionGoal section={section} me={me} />}
            {visible.map(({ s, g, i, rows }) => {
              const key = groupKey(s, i);
              return (
                <Group key={key} id={key} name={needle ? `${s.name}: ${g.name}` : g.name} group={g} done={g.rows.filter(isDone).length}
                  open={needle ? true : !!open[key]} onToggle={needle ? undefined : () => setOpen((o) => ({ ...o, [key]: !o[key] }))}>
                  {rows.map((r) => <Row key={r.key} row={r} done={isDone(r)} highlighted={target?.key === r.key} onTickLesson={() => toggleLesson(r)} />)}
                </Group>
              );
            })}
            {visible.length === 0 && <p className="py-7 text-center text-muted">{needle ? "Nothing matches. Try another word or level." : "Nothing left here at this level."}</p>}
          </Card>
          {!needle && (
            <nav aria-label="Other sheet sections" className="@4xl:hidden">
              <SectionList tiles sections={sections.filter((s) => s.id !== selected)} selected={null} onPick={pickBelow} />
            </nav>
          )}
        </div>
      </div>
      <p className="text-footnote text-muted">
        Easy, medium and hard follow LeetCode where the problem is there, and Striver’s Basic, Core and Pro levels where it isn’t. Problem order from{" "}
        <a href="https://takeuforward.org/prep-hub/strivers-a2z-dsa-sheet" target="_blank" rel="noopener noreferrer" className="font-semibold text-secondary-500 hover:underline">Striver’s A2Z sheet on takeUforward</a>.
      </p>
    </div>
  );
}

function Bar({ value, className, size }: { value: number; className: string; size: string }) {
  return (
    <span aria-hidden className={cn("well block overflow-hidden rounded-full", size)}>
      <span className={cn("block h-full origin-left rounded-full transition-transform duration-(--dur-progress) ease-out-strong", className)} style={{ transform: `scaleX(${Math.min(1, value || 0)})` }} />
    </span>
  );
}

function SectionList({ sections, selected, onPick, tiles = false }: { sections: SheetSectionView[]; selected: string | null; onPick: (id: string) => void; tiles?: boolean }) {
  return (
    <ul className={tiles ? "space-y-2.5" : "space-y-0.5"}>
      {sections.map((s) => {
        const on = s.id === selected;
        return (
          <li key={s.id}>
            <button type="button" aria-current={on || undefined} onClick={() => onPick(s.id)}
              className={cn("flex min-h-12.5 w-full items-center gap-2.5 px-3 py-2 text-left", tiles ? "tile rounded-[1.375rem] px-4" : cn("rounded-[1.0625rem] transition-colors duration-(--dur-fast)", on ? "drop" : "hover:bg-ink/[0.04] dark:hover:bg-white/6"))}>
              <span className="min-w-0 flex-1">
                <span className="block text-callout font-semibold leading-tight">{s.name}</span>
                <span className="block text-caption text-muted">{s.when}</span>
              </span>
              <span className="whitespace-nowrap text-footnote tabular-nums text-muted">{!s.need ? "Bonus" : s.complete ? "Done" : `${s.got} of ${s.required}`}</span>
              <span className="w-11 shrink-0"><Bar value={s.need ? s.got / s.required : 0} size="h-1.5" className={s.complete ? "bg-mint-500" : "bg-you-500"} /></span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** What completes the section, as beads that fill in. */
function SectionGoal({ section: s, me }: { section: SheetSectionView; me: Person }) {
  const needs = s.need ? s.need.map((n, i) => (n ? `${n} ${LEVELS[i]}` : "")).filter(Boolean) : [];
  const text = !s.need ? "No minimum here. Dip in whenever you like."
    : s.complete ? "Section complete. Anything else you solve here is a bonus."
    : `To complete this section, solve any ${needs.length > 1 ? `${needs.slice(0, -1).join(", ")} and ${needs.at(-1)}` : needs[0]}.`;
  return (
    <div data-testid="section-goal" className={cn("mb-3.5 rounded-[1.375rem] px-4.5 py-4", s.complete ? "bg-mint-300/35 dark:bg-mint-500/20" : "bg-you-300/18")}>
      <div className="flex items-center gap-3">
        <p className="flex-1 text-pretty font-semibold">{text}</p>
        {s.complete && <span className="-my-2.5"><CharacterSvg id={me.avatarId} accessory={me.accessory} size={56} animated mood="cheer" /></span>}
      </div>
      {s.need && (
        <div className="mt-3 flex flex-wrap gap-x-7 gap-y-3">
          {s.need.map((n, i) => n > 0 && (
            <div key={i}>
              <p className="mb-1.5 text-footnote font-semibold">{title(LEVELS[i])} <span className="font-medium text-muted">{Math.min(n, s.solved[i])} of {n}</span></p>
              <div aria-hidden className="flex max-w-60 flex-wrap gap-1.5">
                {Array.from({ length: n }, (_, k) => (
                  <span key={k} className={cn("size-3.5 rounded-full transition-colors duration-(--dur-base)", k < s.solved[i] ? LEVEL_FILL[LEVELS[i]] : "bg-surface/80 ring-[1.5px] ring-inset ring-line-strong")} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Group({ id, name, group, done, open, onToggle, children }: { id: string; name: string; group: SheetGroupView; done: number; open: boolean; onToggle?: () => void; children: React.ReactNode }) {
  const pill = <Badge tone={done === group.rows.length ? "mint" : "neutral"} className="tabular-nums">{done} of {group.rows.length}</Badge>;
  return (
    <div className="border-t border-line">
      <h3 className="font-semibold">
        {onToggle ? (
          <button type="button" aria-expanded={open} aria-controls={`${id}-rows`} onClick={onToggle} className="flex min-h-12.5 w-full items-center gap-2.5 text-left">
            <ChevronDown className={cn("size-4.5 text-muted transition-transform duration-(--dur-fast)", !open && "-rotate-90")} aria-hidden />
            <span className="flex-1">{name}</span>{pill}
          </button>
        ) : <span className="flex min-h-12.5 items-center gap-2.5"><span className="flex-1">{name}</span>{pill}</span>}
      </h3>
      {open && <ul id={`${id}-rows`} className="mb-3">{children}</ul>}
    </div>
  );
}

function Row({ row, done, highlighted, onTickLesson }: { row: SheetRowView; done: boolean; highlighted: boolean; onTickLesson: () => void }) {
  const site = row.url.startsWith("https://leetcode.com") ? "LeetCode" : "takeUforward";
  return (
    <li id={row.key} tabIndex={-1} className={cn("flex items-center gap-3 rounded-2xl py-2 pl-1 pr-2 outline-none transition-colors duration-(--dur-slow) @2xl:pl-7", highlighted && "bg-you-300/22")}>
      {row.problemId ? (
        <QuickLog problemId={row.problemId} title={row.title} revisionId={null} check={{ done }} />
      ) : (
        <button type="button" role="checkbox" aria-checked={done} aria-label={row.title} onClick={onTickLesson} className="relative grid size-6 place-items-center after:absolute after:-inset-2.5"><TickBox on={done} /></button>
      )}
      <span className="min-w-0 flex-1 text-pretty font-medium leading-snug">{row.title}</span>
      {row.level === "lesson" ? <Badge>Lesson</Badge> : <DifficultyBadge difficulty={row.level} />}
      <a href={row.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${row.title} on ${site}`}
        className="inline-flex min-h-8 items-center gap-1.5 text-callout font-semibold text-secondary-500 hover:underline @2xl:min-w-29">
        <span className="hidden @2xl:inline">{site}</span><ExternalLink className="size-3.5" aria-hidden />
      </a>
    </li>
  );
}
