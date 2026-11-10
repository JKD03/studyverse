"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { ExternalLink, Search, SearchX } from "lucide-react";
import { Badge, Button, DifficultyBadge, EmptyState, cn, inputClass, selectClass } from "@/components/ui/primitives";
import { platformLabel } from "@/lib/format";

export interface ProblemRow {
  id: string; title: string; difficulty: "easy" | "medium" | "hard"; pattern: string; minutes: number; url: string; platform: string;
  topicId: string; topicTitle: string; trackId: string; set: string; status: "new" | "tried" | "helped" | "solo"; lastAttempt: string | null;
}

const STATUS = {
  new: { label: "Not attempted", tone: "neutral" }, tried: { label: "Attempted", tone: "coral" },
  helped: { label: "Solved with help", tone: "sky" }, solo: { label: "Solved solo", tone: "mint" },
} as const;

export function ProblemLibrary({ rows, tracks }: { rows: ProblemRow[]; tracks: { id: string; title: string }[] }) {
  const [q, setQ] = useState("");
  const [track, setTrack] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [status, setStatus] = useState("all");
  const [set, setSet] = useState("all");

  // Typing stays instant; the 300+ row filter catches up a beat later.
  const deferredQ = useDeferredValue(q);
  const filtered = useMemo(() => {
    const needle = deferredQ.trim().toLowerCase();
    return rows.filter((r) =>
      (track === "all" || r.trackId === track) &&
      (difficulty === "all" || r.difficulty === difficulty) &&
      (status === "all" || r.status === status) &&
      (set === "all" || r.set === set) &&
      (!needle || r.title.toLowerCase().includes(needle) || r.pattern.toLowerCase().includes(needle) || r.topicTitle.toLowerCase().includes(needle)));
  }, [rows, deferredQ, track, difficulty, status, set]);

  const counts = useMemo(() => ({
    solo: rows.filter((r) => r.status === "solo").length,
    helped: rows.filter((r) => r.status === "helped").length,
  }), [rows]);

  const select = selectClass;
  const filtering = track !== "all" || difficulty !== "all" || status !== "all" || set !== "all" || q !== "";
  const clear = () => { setQ(""); setTrack("all"); setDifficulty("all"); setStatus("all"); setSet("all"); };

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-2 text-sm">
        <Badge tone="mint">{counts.solo} solved solo</Badge>
        <Badge tone="sky">{counts.helped} solved with help</Badge>
        <Badge>{rows.length - counts.solo - counts.helped} to go</Badge>
      </div>
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto_auto]">
        <label className="relative">
          <span className="sr-only">Search problems</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title, pattern or topic…" autoComplete="off" spellCheck={false} className={cn(inputClass, "pl-9")} />
        </label>
        <select aria-label="Track" value={track} onChange={(e) => setTrack(e.target.value)} className={select}>
          <option value="all">All tracks</option>
          {tracks.filter((t) => rows.some((r) => r.trackId === t.id)).map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
        <select aria-label="Difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className={select}>
          <option value="all">Any difficulty</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option>
        </select>
        <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={select}>
          <option value="all">Any status</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <select aria-label="Problem set" value={set} onChange={(e) => setSet(e.target.value)} className={select}>
          <option value="all">All sets</option>
          {["foundation", "core", "pattern", "timed", "advanced", "revision", "extension"].map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={<SearchX />} title="No problems match those filters" action={<Button variant="secondary" size="sm" onClick={clear}>Clear filters</Button>}>
          Try another pattern name, or widen the track and difficulty.
        </EmptyState>
      ) : (
        <div className={cn("overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface shadow-soft transition-opacity duration-(--dur-fast)", deferredQ !== q && "opacity-70")}>
          <table className="w-full text-sm">
            <thead className="bg-surface-2 text-left text-xs font-bold text-muted">
              <tr>
                <th scope="col" className="px-4 py-2.5">Problem</th>
                <th scope="col" className="hidden px-3 py-2.5 md:table-cell">Topic</th>
                <th scope="col" className="px-3 py-2.5">Level</th>
                <th scope="col" className="hidden px-3 py-2.5 sm:table-cell">Status</th>
                <th scope="col" className="px-3 py-2.5"><span className="sr-only">Links</span></th>
              </tr>
            </thead>
            {/* Re-keyed when a filter changes so the new set fades in; typing doesn't animate. */}
            <tbody key={`${track}|${difficulty}|${status}|${set}`} className="animate-[fade_160ms_ease-out]">
              {filtered.slice(0, 400).map((r) => (
                <tr key={r.id} className="border-t border-line hover:bg-surface-2/50">
                  <td className="px-4 py-2.5">
                    <Link href={`/problems/${r.id}`} className="font-bold text-ink hover:text-primary-500">{r.title}</Link>
                    <p className="text-xs text-muted">{r.pattern} · ~{r.minutes} min · <span className="capitalize">{r.set}</span></p>
                  </td>
                  <td className="hidden px-3 py-2.5 md:table-cell"><Link href={`/topics/${r.topicId}/practice`} className="text-ink-soft hover:text-primary-500">{r.topicTitle}</Link></td>
                  <td className="px-3 py-2.5"><DifficultyBadge difficulty={r.difficulty} /></td>
                  <td className="hidden px-3 py-2.5 sm:table-cell"><Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge></td>
                  <td className="px-3 py-2.5 text-right">
                    <a href={r.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${r.title} on ${platformLabel(r.platform)}`} className="inline-flex rounded-full p-1.5 text-secondary-500 hover:bg-secondary-100">
                      <ExternalLink className="size-4" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 flex items-center gap-3 text-xs text-muted" aria-live="polite">
        Showing {Math.min(filtered.length, 400)} of {filtered.length}.
        {filtering && filtered.length > 0 && <button type="button" onClick={clear} className="font-bold text-secondary-500 hover:text-secondary-700">Clear filters</button>}
      </p>
    </div>
  );
}
