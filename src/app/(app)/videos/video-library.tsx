"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { ResourceList } from "@/components/resource-list";
import { EmptyState, cn, inputClass } from "@/components/ui/primitives";
import type { Resource } from "@/lib/types";

type Row = Resource & { trackId: string; topicTitle: string };

export function VideoLibrary({ rows, tracks }: { rows: Row[]; tracks: { id: string; title: string }[] }) {
  const [q, setQ] = useState("");
  const [track, setTrack] = useState("all");
  const [instructor, setInstructor] = useState("all");
  const instructors = useMemo(() => [...new Set(rows.map((r) => r.instructor))].sort(), [rows]);
  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter((r) => (track === "all" || r.trackId === track) && (instructor === "all" || r.instructor === instructor) &&
      (!n || r.title.toLowerCase().includes(n) || r.topicTitle.toLowerCase().includes(n) || r.description.toLowerCase().includes(n)));
  }, [rows, q, track, instructor]);
  const select = "rounded-xl border border-line-strong bg-surface px-3 py-2 text-sm font-semibold text-ink";

  return (
    <div>
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <label className="relative">
          <span className="sr-only">Search videos</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search lessons or topics" className={cn(inputClass, "pl-9")} />
        </label>
        <select aria-label="Track" value={track} onChange={(e) => setTrack(e.target.value)} className={select}>
          <option value="all">All tracks</option>
          {tracks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
        <select aria-label="Instructor" value={instructor} onChange={(e) => setInstructor(e.target.value)} className={select}>
          <option value="all">All instructors</option>
          {instructors.map((i) => <option key={i} value={i}>{i}</option>)}
        </select>
      </div>
      {filtered.length ? <ResourceList resources={filtered} showTopic={(r) => (r as Row).topicTitle} /> : <EmptyState title="No lessons match" />}
    </div>
  );
}
