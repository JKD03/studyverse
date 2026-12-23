import { Card, EmptyState } from "@/components/ui/primitives";
import type { Competitor } from "@/lib/competition-view";

const COLORS = ["var(--color-you-500)", "var(--color-rival-500)"];
const SIZE = 260, C = SIZE / 2, R = 92;

/**
 * Roadmap completion per track for both players: the only per-skill figure that is recorded the
 * same way for both of you. Values also listed in a table for screen readers.
 */
export function SkillsRadar({ players, tracks }: { players: Competitor[]; tracks: { id: string; code: string; title: string }[] }) {
  const n = tracks.length;
  const any = players.some((p) => p.skills.some((v) => v > 0));
  const pt = (i: number, v: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return [C + Math.cos(a) * R * (v / 100), C + Math.sin(a) * R * (v / 100)] as const;
  };
  const name = (p: Competitor) => (p.isMe ? "You" : p.name);

  return (
    <Card className="min-w-0" data-testid="skills">
      <h2 className="font-display text-title-3 font-semibold text-ink">Skills</h2>
      <p className="mb-2 text-footnote text-muted">Topics completed in each track</p>
      {!any || n < 3 ? (
        <EmptyState title="Nothing to compare yet" className="py-8">Complete a topic in any track and your skill shape starts to appear here.</EmptyState>
      ) : (
        <>
          <ul className="mb-1 flex flex-wrap gap-4 text-caption font-bold text-ink-soft" aria-label="Legend">
            {players.map((p, i) => <li key={p.id} className="flex items-center gap-1.5"><span aria-hidden className="size-2.5 rounded-sm" style={{ background: COLORS[i] }} />{name(p)}</li>)}
          </ul>
          <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="mx-auto block w-full max-w-[300px]" role="img"
            aria-label={`Track completion. ${players.map((p) => `${name(p)}: ${tracks.map((t, i) => `${t.title} ${p.skills[i]}%`).join(", ")}`).join(". ")}`}>
            {[25, 50, 75, 100].map((v) => (
              <polygon key={v} points={tracks.map((_, i) => pt(i, v).join(",")).join(" ")} fill="none" stroke="var(--sv-border)" strokeWidth={1} />
            ))}
            {tracks.map((t, i) => {
              const [x, y] = pt(i, 100);
              const [lx, ly] = pt(i, 122);
              return (
                <g key={t.id}>
                  <line x1={C} y1={C} x2={x} y2={y} stroke="var(--sv-border)" />
                  <text x={lx} y={ly} dy="0.32em" textAnchor={Math.abs(lx - C) < 6 ? "middle" : lx > C ? "start" : "end"} className="fill-muted text-[10px] font-bold">
                    <title>{t.title}</title>{t.code}
                  </text>
                </g>
              );
            })}
            {players.map((p, pi) => (
              <g key={p.id} className="radar-shape" style={{ transformOrigin: `${C}px ${C}px`, animationDelay: `${pi * 120}ms` }}>
                <polygon points={p.skills.map((v, i) => pt(i, v).join(",")).join(" ")} fill={COLORS[pi]} fillOpacity={0.14} stroke={COLORS[pi]} strokeWidth={2} strokeLinejoin="round" />
                {p.skills.map((v, i) => {
                  const [x, y] = pt(i, v);
                  return <circle key={i} cx={x} cy={y} r={3.5} fill={COLORS[pi]} stroke="var(--sv-surface)" strokeWidth={2}><title>{`${name(p)} · ${tracks[i].title}: ${v}%`}</title></circle>;
                })}
              </g>
            ))}
          </svg>
          {/* sr-only on a wrapper: tables ignore the 1px width and would overflow the page. */}
          <div className="sr-only"><table>
            <caption>Topics completed per track, percent</caption>
            <thead><tr><th scope="col">Track</th>{players.map((p) => <th key={p.id} scope="col">{name(p)}</th>)}</tr></thead>
            <tbody>{tracks.map((t, i) => <tr key={t.id}><th scope="row">{t.title}</th>{players.map((p) => <td key={p.id}>{p.skills[i]}%</td>)}</tr>)}</tbody>
          </table></div>
          <p className="mt-1 text-center text-caption text-muted">{tracks.map((t) => `${t.code} ${t.title.split(" ")[0]}`).join(" · ")}</p>
        </>
      )}
    </Card>
  );
}
