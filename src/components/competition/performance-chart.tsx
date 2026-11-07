"use client";

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { GlassSegmentedControl } from "@/components/ui/glass";
import { Card, cn } from "@/components/ui/primitives";
import type { Competitor } from "@/lib/competition-view";
import type { DayPoint } from "@/lib/competition";

type Metric = "points" | "solved";
type Range = "week" | "month";
const SERIES = [{ color: "var(--color-you-500)" }, { color: "var(--color-rival-500)" }];
const H = 240, PAD = { t: 16, r: 56, b: 28, l: 36 };

const dayLabel = (iso: string, long = false) =>
  new Intl.DateTimeFormat("en-GB", long ? { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" } : { weekday: "short", timeZone: "UTC" }).format(new Date(iso));
const shortDate = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(iso));

function niceMax(v: number) {
  if (v <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = [1, 2, 2.5, 5, 10].find((m) => m * pow >= v)!;
  return n * pow;
}

/**
 * Daily points (or problems solved) for both players. Crosshair + one tooltip listing both
 * series; arrow keys move it; a table view carries every value. Future days are not drawn.
 */
export function PerformanceChart({ players }: { players: Competitor[] }) {
  const [metric, setMetric] = useState<Metric>("points");
  const [range, setRange] = useState<Range>("week");
  const [active, setActive] = useState<number | null>(null);
  const [width, setWidth] = useState(720);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const series = useMemo(() => players.map((p) => p.series[range]), [players, range]);
  const days = series[0]?.map((d) => d.day) ?? [];
  const val = (d: DayPoint) => d[metric];
  const max = niceMax(Math.max(0, ...series.flat().map((d) => val(d) ?? 0)));
  const hasAny = series.flat().some((d) => (val(d) ?? 0) > 0);
  const innerW = width - PAD.l - PAD.r, innerH = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (days.length <= 1 ? innerW / 2 : (i * innerW) / (days.length - 1));
  const y = (v: number) => PAD.t + innerH - (v / max) * innerH;
  const unit = metric === "points" ? "pts" : "solved";
  const labelEvery = days.length > 10 ? Math.ceil(days.length / (width < 520 ? 4 : 7)) : 1;

  const path = (s: DayPoint[]) => {
    let d = "";
    s.forEach((p, i) => { const v = val(p); if (v === null) return; d += `${d ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`; });
    return d;
  };
  const lastIdx = (s: DayPoint[]) => { for (let i = s.length - 1; i >= 0; i--) if (val(s[i]) !== null) return i; return -1; };

  // End labels: nudge apart when both lines finish at (nearly) the same height.
  const endLabelY = series.map((s) => { const i = lastIdx(s); return i >= 0 ? y(val(s[i]) ?? 0) : 0; });
  if (endLabelY.length === 2 && Math.abs(endLabelY[0] - endLabelY[1]) < 13) {
    const mid = (endLabelY[0] + endLabelY[1]) / 2;
    endLabelY[0] = mid - 7; endLabelY[1] = mid + 7;
  }

  const onMove = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    const i = Math.round(((clientX - r.left - PAD.l) / innerW) * (days.length - 1));
    setActive(Math.max(0, Math.min(days.length - 1, i)));
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") return;
    e.preventDefault();
    setActive((a) => {
      if (e.key === "Home") return 0;
      if (e.key === "End") return days.length - 1;
      const cur = a ?? (e.key === "ArrowLeft" ? days.length : -1);
      return Math.max(0, Math.min(days.length - 1, cur + (e.key === "ArrowRight" ? 1 : -1)));
    });
  };
  const name = (p: Competitor) => (p.isMe ? "You" : p.name);

  return (
    <Card className="min-w-0" data-testid="performance-chart">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-title-3 font-semibold text-ink">Performance</h2>
          <p className="text-footnote text-muted">{metric === "points" ? "Competition points" : "New problems solved"} per day · {range === "week" ? "this week" : "last 30 days"} · UTC days</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <GlassSegmentedControl label="Measure" size="sm" value={metric} onChange={setMetric} options={[{ value: "points", label: "Points" }, { value: "solved", label: "Problems" }]} />
          <GlassSegmentedControl label="Time range" size="sm" value={range} onChange={(r) => { setRange(r); setActive(null); }} options={[{ value: "week", label: "Week" }, { value: "month", label: "30 days" }]} />
        </div>
      </div>

      <ul className="mb-2 flex flex-wrap gap-4 text-caption font-bold text-ink-soft" aria-label="Legend">
        {players.map((p, i) => (
          <li key={p.id} className="flex items-center gap-1.5"><span aria-hidden className="h-0.5 w-4 rounded-full" style={{ background: SERIES[i].color }} />{name(p)}</li>
        ))}
      </ul>

      <div ref={box} className="relative select-none" onPointerMove={(e) => onMove(e.clientX)} onPointerLeave={() => setActive(null)}>
        <svg width={width} height={H} viewBox={`0 0 ${width} ${H}`} role="img" tabIndex={0} onKeyDown={onKey} onBlur={() => setActive(null)}
          aria-label={`${metric === "points" ? "Points" : "Problems solved"} per day for ${players.map(name).join(" and ")}. Use left and right arrows to read each day.`}
          className="block max-w-full overflow-visible rounded-lg">
          {[0, 0.5, 1].map((f) => (
            <g key={f}>
              <line x1={PAD.l} x2={width - PAD.r} y1={y(max * f)} y2={y(max * f)} stroke="var(--sv-border)" strokeDasharray={f ? "3 4" : undefined} />
              <text x={PAD.l - 8} y={y(max * f)} dy="0.32em" textAnchor="end" className="fill-muted text-[11px] tabular-nums">{Math.round(max * f)}</text>
            </g>
          ))}
          {days.map((d, i) => (i % labelEvery === 0 || i === days.length - 1) && (
            <text key={d} x={x(i)} y={H - 8} textAnchor="middle" className={cn("text-[11px]", active === i ? "fill-ink font-bold" : "fill-muted")}>
              {range === "week" ? dayLabel(d) : shortDate(d)}
            </text>
          ))}
          {active !== null && <line x1={x(active)} x2={x(active)} y1={PAD.t} y2={PAD.t + innerH} stroke="var(--sv-border-strong)" />}
          {series.map((s, si) => (
            <g key={si}>
              {/* pathLength=1 lets the draw-in work at any width; reduced motion makes it instant. */}
              <path key={`${metric}-${range}`} d={path(s)} pathLength={1} fill="none" stroke={SERIES[si].color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round"
                className="[stroke-dasharray:1] animate-[draw_800ms_var(--ease-out-strong)_both]" />
              {lastIdx(s) >= 0 && (() => { const i = lastIdx(s); const v = val(s[i])!; return (
                <g>
                  <circle cx={x(i)} cy={y(v)} r={4} fill={SERIES[si].color} stroke="var(--sv-surface)" strokeWidth={2} />
                  <text x={x(i) + 8} y={endLabelY[si]} dy="0.32em" className="fill-ink-soft text-[11px] font-bold tabular-nums">{v}</text>
                </g>); })()}
              {active !== null && val(s[active]) !== null && (
                <circle cx={x(active)} cy={y(val(s[active])!)} r={5} fill={SERIES[si].color} stroke="var(--sv-surface)" strokeWidth={2} />
              )}
            </g>
          ))}
        </svg>
        {!hasAny && (
          <p className="pointer-events-none absolute inset-x-0 top-1/3 text-center text-callout text-muted">
            No {metric === "points" ? "points" : "problems solved"} in this range yet. Solve a problem or pass a test to get on the board.
          </p>
        )}
        {active !== null && (
          <div role="status" className="glass-thick pointer-events-none absolute top-2 z-(--z-raised) min-w-36 rounded-xl px-3 py-2 text-caption"
            style={{ left: Math.min(Math.max(8, x(active) + 12), width - 160) }}>
            <p className="mb-1 font-bold text-ink-soft">{dayLabel(days[active], true)}</p>
            {players.map((p, i) => {
              const v = val(series[i][active]);
              return (
                <p key={p.id} className="flex items-center gap-2">
                  <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: SERIES[i].color }} />
                  <strong className="tabular-nums text-ink">{v === null ? "—" : `${v} ${unit}`}</strong>
                  <span className="text-muted">{name(p)}</span>
                </p>
              );
            })}
          </div>
        )}
      </div>

      <details className="mt-3 text-footnote">
        <summary className="cursor-pointer font-bold text-primary-500">Show as table</summary>
        <div className="mt-2 max-h-64 overflow-auto rounded-xl ring-1 ring-line">
          <table className="w-full text-left tabular-nums">
            <thead className="bg-surface-2 text-muted"><tr><th scope="col" className="px-3 py-1.5">Day</th>{players.map((p) => <th key={p.id} scope="col" className="px-3 py-1.5">{name(p)}</th>)}</tr></thead>
            <tbody>
              {days.map((d, i) => (
                <tr key={d} className="border-t border-line"><th scope="row" className="px-3 py-1 font-semibold">{dayLabel(d, true)}</th>
                  {series.map((s, si) => <td key={si} className="px-3 py-1">{val(s[i]) ?? "—"}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Card>
  );
}
