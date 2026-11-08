"use client";

import { useState, useTransition } from "react";
import { Bookmark, BookmarkCheck, Clock, Trash2 } from "lucide-react";
import { Button, cn, inputClass } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { addMark, deleteMark } from "@/app/actions/marks";
import { atTime, formatTimestamp, parseTimestamp, type StudyMark } from "@/lib/marks";

/**
 * Save a video to the topic notebook, optionally at a moment and with a note. Several saves per
 * video are fine (one per moment worth remembering).
 */
export function VideoMarks({ topicId, resourceId, url, title, initial, available }: {
  topicId: string; resourceId: string; url: string; title: string; initial: StudyMark[]; available: boolean;
}) {
  const [marks, setMarks] = useState(initial);
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const saved = marks.length > 0;

  const save = () => {
    const ts = parseTimestamp(time);
    if (Number.isNaN(ts)) { setError("Use minutes:seconds, like 12:30, or leave it empty."); return; }
    setError(null);
    start(async () => {
      const r = await addMark({ kind: "video", topicId, resourceId, timestamp: ts, note: note.trim() || null });
      if (!r.ok) { toast({ kind: "error", title: "Couldn't save the video", body: r.error }); return; }
      setMarks((m) => [...m, r.data]);
      setTime(""); setNote(""); setOpen(false);
      toast({ kind: "success", title: "Saved to your notebook", body: title });
    });
  };
  const remove = (id: string) => start(async () => {
    const before = marks;
    setMarks((m) => m.filter((x) => x.id !== id));
    const r = await deleteMark(id);
    if (!r.ok) { setMarks(before); toast({ kind: "error", title: r.error }); }
  });

  if (!available) return null;
  return (
    <div className="mt-2 px-1" data-testid={`video-marks-${resourceId}`}>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
          className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-footnote font-bold transition-colors pointer-coarse:py-2.5",
            saved ? "bg-primary-100 text-primary-700 dark:bg-primary-500/20 dark:text-primary-200" : "text-ink-soft hover:bg-ink/[0.05] hover:text-ink")}>
          {saved ? <BookmarkCheck className="size-4" aria-hidden /> : <Bookmark className="size-4" aria-hidden />}
          {saved ? `Saved${marks.length > 1 ? ` · ${marks.length}` : ""}` : "Save to notebook"}
        </button>
        {saved && !open && <button type="button" onClick={() => setOpen(true)} className="text-footnote font-bold text-primary-500 hover:text-primary-700">Add a moment</button>}
      </div>
      {marks.length > 0 && (
        <ul className="mt-2 space-y-1.5">
          {marks.map((m) => (
            <li key={m.id} className="flex items-start gap-2 rounded-xl bg-surface-2/80 px-2.5 py-1.5 text-footnote">
              {m.timestamp_seconds !== null ? (
                <a href={atTime(url, m.timestamp_seconds)} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 font-bold tabular-nums text-primary-500 hover:text-primary-700">
                  <Clock className="size-3.5" aria-hidden />{formatTimestamp(m.timestamp_seconds)}
                </a>
              ) : <span className="shrink-0 font-bold text-muted">Whole video</span>}
              <span className="min-w-0 flex-1 text-ink-soft">{m.note}</span>
              <button type="button" onClick={() => remove(m.id)} aria-label="Remove this save" className="grid size-6 shrink-0 place-items-center rounded-full text-muted hover:bg-ink/[0.06] hover:text-coral-500"><Trash2 className="size-3.5" /></button>
            </li>
          ))}
        </ul>
      )}
      {open && (
        <form onSubmit={(e) => { e.preventDefault(); save(); }} className="mt-2 grid gap-2 rounded-xl bg-surface-2/80 p-2.5 sm:grid-cols-[7rem_1fr]">
          <label className="block">
            <span className="mb-1 block text-caption font-bold text-muted">At (optional)</span>
            <input value={time} onChange={(e) => setTime(e.target.value)} placeholder="12:30" inputMode="numeric" aria-invalid={!!error} className={cn(inputClass, "py-1.5 text-sm")} />
          </label>
          <label className="block">
            <span className="mb-1 block text-caption font-bold text-muted">Note (optional)</span>
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={4000} placeholder="What's worth remembering here…" className={cn(inputClass, "py-1.5 text-sm")} />
          </label>
          {error && <p role="alert" className="text-footnote font-semibold text-coral-500 sm:col-span-2">{error}</p>}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button size="sm" variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button size="sm" type="submit" pending={pending}>Save</Button>
          </div>
        </form>
      )}
    </div>
  );
}
