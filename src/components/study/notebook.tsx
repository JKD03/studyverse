import Link from "next/link";
import { Clock, PlayCircle, StickyNote } from "lucide-react";
import { Card, cn } from "@/components/ui/primitives";
import { atTime, formatTimestamp, type MarkColor, type StudyMark } from "@/lib/marks";
import type { Resource } from "@/lib/types";
import { Markdown } from "@/components/markdown";
import { PaintedQuote } from "./painted-quote";

const BAR: Record<MarkColor, string> = { yellow: "bg-[#ffd666]", pink: "bg-[#f4a7c0]", blue: "bg-[#8db8f6]", green: "bg-[#a7e2c6]" };

/**
 * One topic's notebook: what you highlighted (in reading order, with your notes), your own notes,
 * and the videos and moments you saved.
 */
export function TopicNotebook({ topic, marks, notes, resources, compact = false }: {
  topic: { id: string; title: string }; marks: StudyMark[]; notes: { id: string; content: string }[]; resources: Map<string, Resource>; compact?: boolean;
}) {
  const highlights = marks.filter((m) => m.kind === "highlight").sort((a, b) => (a.start_offset ?? 0) - (b.start_offset ?? 0));
  const videos = marks.filter((m) => m.kind === "video");
  return (
    <div className={cn("grid gap-5", !compact && "lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]")}>
      <section aria-label={`Highlights in ${topic.title}`} className="min-w-0">
        <h3 className="mb-2 flex items-center justify-between text-footnote font-bold text-muted">
          Highlights <Link href={`/topics/${topic.id}/read`} className="text-primary-500 hover:text-primary-700">Open notes</Link>
        </h3>
        {highlights.length === 0 ? <p className="text-callout text-muted">Nothing highlighted yet. Select text while reading to collect it here.</p> : (
          <ol className="space-y-2.5">
            {highlights.map((m) => (
              <li key={m.id} className="flex gap-2.5 rounded-xl bg-surface-2/70 p-3">
                <span aria-hidden className={cn("w-1 shrink-0 rounded-full", BAR[m.color])} />
                <div className="min-w-0">
                  <PaintedQuote color={m.color}>
                    {m.quote_md ? <Markdown source={m.quote_md} /> : <p className="text-callout text-ink">{m.quote}</p>}
                  </PaintedQuote>
                  {m.note && <p className="mt-1.5 text-footnote text-ink-soft"><StickyNote className="mr-1 inline size-3.5 text-primary-500" aria-hidden />{m.note}</p>}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
      <div className="min-w-0 space-y-5">
        <section aria-label={`Saved videos for ${topic.title}`}>
          <h3 className="mb-2 flex items-center justify-between text-footnote font-bold text-muted">
            Saved videos <Link href={`/topics/${topic.id}/watch`} className="text-primary-500 hover:text-primary-700">Open videos</Link>
          </h3>
          {videos.length === 0 ? <p className="text-callout text-muted">No videos saved. Use “Save to notebook” under any video.</p> : (
            <ul className="space-y-2">
              {videos.map((m) => {
                const r = m.resource_id ? resources.get(m.resource_id) : undefined;
                return (
                  <li key={m.id} className="rounded-xl bg-surface-2/70 p-3 text-callout">
                    <a href={r ? atTime(r.url, m.timestamp_seconds) : "#"} target="_blank" rel="noopener noreferrer" className="group flex items-start gap-2">
                      <PlayCircle className="mt-0.5 size-4 shrink-0 text-coral-500" aria-hidden />
                      <span className="min-w-0">
                        <span className="block font-bold text-ink group-hover:text-primary-500">{r?.title ?? "Video"}</span>
                        {m.timestamp_seconds !== null && <span className="inline-flex items-center gap-1 text-footnote font-bold tabular-nums text-primary-500"><Clock className="size-3.5" aria-hidden />at {formatTimestamp(m.timestamp_seconds)}</span>}
                        {m.note && <span className="block text-footnote text-ink-soft">{m.note}</span>}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        {notes.length > 0 && (
          <section aria-label={`Your notes for ${topic.title}`}>
            <h3 className="mb-2 text-footnote font-bold text-muted">Your notes</h3>
            <ul className="space-y-2">
              {notes.map((n) => <li key={n.id} className="whitespace-pre-wrap rounded-xl bg-surface-2/70 p-3 text-callout text-ink">{n.content}</li>)}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}

export function NotebookUnavailable() {
  return (
    <Card>
      <p className="text-callout text-ink-soft">The notebook needs the latest database update (the <code>study_marks</code> migration). Once it&apos;s applied, highlights and saved videos appear here.</p>
    </Card>
  );
}
