"use client";

import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { GlassSegmentedControl } from "@/components/ui/glass";
import { Card, cn } from "@/components/ui/primitives";
import type { Competitor } from "@/lib/competition-view";
import type { HeatDay } from "@/lib/competition";

// Sequential: one hue, light to dark, from the active theme's accent ramp. Level 0 is the empty well.
const LEVELS = ["bg-surface-2", "bg-primary-300/35", "bg-primary-300/70", "bg-primary-300", "bg-primary-500"];
const level = (d: HeatDay) => (d.attempts === 0 && d.points === 0 ? 0 : d.attempts <= 1 ? 1 : d.attempts <= 3 ? 2 : d.attempts <= 5 ? 3 : 4);
const fmt = (iso: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso));
const ROWS = ["Mon", "", "Wed", "", "Fri", "", ""];

/**
 * Problem-solving activity by day (UTC), GitHub-style. One tab stop: arrow keys walk the days and
 * the detail line reads out the focused day; hover shows the same details.
 */
export function ActivityHeatmap({ players, weeks }: { players: Competitor[]; weeks: number }) {
  const [who, setWho] = useState(players[0].id);
  const p = players.find((x) => x.id === who) ?? players[0];
  const [active, setActive] = useState<number | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const days = p.heat;
  const today = days.length - 1;

  const months = useMemo(() => {
    const out: { col: number; label: string }[] = [];
    let last = "";
    for (let c = 0; c < weeks; c++) {
      const d = days[c * 7];
      if (!d) continue;
      const m = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(new Date(d.day));
      if (m === last) continue;
      last = m;
      // A month with only a column or two before the next has no room for its label.
      if (out.length && c - out[out.length - 1].col < 3) out.pop();
      out.push({ col: c, label: m });
    }
    return out;
  }, [days, weeks]);

  const activeDays = days.filter((d) => d.attempts > 0 || d.points > 0).length;
  const shown = active ?? today;
  const d = days[shown];

  const onKey = (e: KeyboardEvent) => {
    const step = { ArrowRight: 7, ArrowLeft: -7, ArrowDown: 1, ArrowUp: -1, Home: -9999, End: 9999 }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    setActive((a) => Math.max(0, Math.min(today, (a ?? today) + step)));
  };

  return (
    <Card className="min-w-0" data-testid="heatmap">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-title-3 font-semibold text-ink">Activity</h2>
          <p className="text-footnote text-muted">{activeDays} active days in {weeks} weeks · streak {p.streak} (best {p.bestStreak})</p>
        </div>
        {players.length > 1 && (
          <GlassSegmentedControl label="Whose activity" size="sm" value={who} onChange={(v) => { setWho(v); setActive(null); }}
            options={players.map((x) => ({ value: x.id, label: x.isMe ? "You" : x.name }))} />
        )}
      </div>

      <div className="overflow-x-auto pb-1 [scrollbar-width:thin]">
        <div className="inline-grid min-w-max grid-cols-[auto_1fr] gap-x-1.5">
          <span />
          <div className="relative mb-1 h-4 text-[0.68rem] text-muted">
            {months.map((m) => <span key={m.col} className="absolute" style={{ left: m.col * 15 }}>{m.label}</span>)}
          </div>
          <div className="grid grid-rows-7 gap-[3px] text-[0.62rem] leading-3 text-muted">{ROWS.map((r, i) => <span key={i} className="h-3">{r}</span>)}</div>
          {/* One focusable group; arrow keys move the day and the live line below reads it out. */}
          <div ref={grid} role="group" tabIndex={0} onKeyDown={onKey} onBlur={() => setActive(null)} onPointerLeave={() => setActive(null)}
            aria-label={`Daily activity for ${p.isMe ? "you" : p.name}, ${weeks} weeks. Use arrow keys to move between days.`} aria-describedby="heat-detail"
            className="grid grid-flow-col grid-rows-7 gap-[3px] rounded-sm">
            {days.map((x, i) => (
              <span key={x.day} aria-hidden onPointerEnter={() => setActive(i)}
                className={cn("heat-cell size-3 rounded-[3.5px] transition-transform duration-(--dur-fast)", LEVELS[level(x)], i === active && "scale-150 outline-2 outline-offset-1 outline-ring")} style={{ animationDelay: `${Math.floor(i / 7) * 16 + (i % 7) * 12}ms` }} />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-caption text-muted">
        <p id="heat-detail" aria-live="polite" className="min-h-4">
          {d && <><strong className="text-ink">{fmt(d.day)}</strong>{active === null ? " (today)" : ""}: {d.attempts} attempts · {d.solved} solved · {d.points} pts</>}
        </p>
        <span className="flex items-center gap-1" aria-hidden>Less {LEVELS.map((l, i) => <span key={i} className={cn("size-2.5 rounded-[3px]", l)} />)} More</span>
      </div>
    </Card>
  );
}
