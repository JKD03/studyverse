"use client";

import { createContext, use, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import { ArrowUpRight, Highlighter, StickyNote, Trash2, X } from "lucide-react";
import { Button, cn, inputClass } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/toast";
import { addMark, deleteMark, updateMark } from "@/app/actions/marks";
import { MARK_COLORS, locate, makeAnchor, type MarkColor, type StudyMark } from "@/lib/marks";
import { rangeToMarkdown } from "@/lib/selection-markdown";

/**
 * Highlights for topic notes, composed from two parts that share state:
 *
 *   <Highlights topicId marks available>
 *     <HighlightArea>{notes}</HighlightArea>   select text → colour or note; click a highlight → edit
 *     <HighlightList />                          everything you marked, with notes, in reading order
 *   </Highlights>
 *
 * Highlights are painted with the CSS Custom Highlight API, so React's DOM is never modified; each
 * one is re-found by its words and context (lib/marks.ts), surviving edits to the notes.
 */
const SWATCH: Record<MarkColor, string> = { yellow: "bg-[#ffd666]", pink: "bg-[#f4a7c0]", blue: "bg-[#8db8f6]", green: "bg-[#a7e2c6]" };
const supportsPaint = () => typeof CSS !== "undefined" && "highlights" in CSS && typeof Highlight !== "undefined";

interface Ctx {
  topicId: string;
  available: boolean;
  marks: StudyMark[];
  setMarks: (fn: (m: StudyMark[]) => StudyMark[]) => void;
  area: React.RefObject<HTMLDivElement | null>;
  ranges: Map<string, Range>;
  tick: number;
  bump: () => void;
}
const HighlightCtx = createContext<Ctx | null>(null);
const useHighlights = () => {
  const c = use(HighlightCtx);
  if (!c) throw new Error("Highlight parts must be inside <Highlights>");
  return c;
};

export function Highlights({ topicId, marks: initial, available, children }: { topicId: string; marks: StudyMark[]; available: boolean; children: ReactNode }) {
  const [marks, setMarksState] = useState(initial.filter((m) => m.kind === "highlight"));
  const area = useRef<HTMLDivElement>(null);
  const [ranges] = useState(() => new Map<string, Range>());
  // `tick` changes after each repaint so the list re-reads which highlights were found.
  const [tick, setTick] = useState(0);
  // Stable updaters: painting depends on them, so they must not change when `tick` does.
  const bump = useCallback(() => setTick((n) => n + 1), []);
  const setMarks = useCallback((fn: (m: StudyMark[]) => StudyMark[]) => setMarksState(fn), []);
  const value = useMemo(() => ({ topicId, available, marks, area, ranges, tick, setMarks, bump }),
    [topicId, available, marks, ranges, tick, setMarks, bump]);
  return <HighlightCtx value={value}>{children}</HighlightCtx>;
}

/** Text offset of a DOM point inside `root` (same counting as root.textContent). */
function offsetOf(root: Node, node: Node, offset: number) {
  const r = document.createRange();
  r.selectNodeContents(root);
  r.setEnd(node, offset);
  return r.toString().length;
}

/** A DOM range for [start, end) of root's text. */
function rangeFor(root: Node, start: number, end: number): Range | null {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let pos = 0;
  const r = document.createRange();
  let began = false;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const len = (n as Text).data.length;
    if (!began && start <= pos + len) { r.setStart(n, start - pos); began = true; }
    if (began && end <= pos + len) { r.setEnd(n, end - pos); return r; }
    pos += len;
  }
  return null;
}

export function HighlightArea({ children }: { children: ReactNode }) {
  const { topicId, available, marks, setMarks, area, ranges, bump } = useHighlights();
  const [tool, setTool] = useState<{ x: number; y: number; start: number; end: number; md: string } | null>(null);
  const [editing, setEditing] = useState<{ x: number; y: number; id: string } | null>(null);
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  const tempId = useRef(0);
  const [, start] = useTransition();
  const toast = useToast();

  // Paint: find every highlight in the current text and register one Highlight per colour.
  const paint = useCallback(() => {
    const root = area.current;
    if (!root) return;
    const text = root.textContent ?? "";
    ranges.clear();
    const byColor = new Map<MarkColor, Range[]>();
    for (const m of marks) {
      const at = locate(text, { quote: m.quote ?? "", prefix: m.prefix ?? "", suffix: m.suffix ?? "", start: m.start_offset });
      const r = at && rangeFor(root, at[0], at[1]);
      if (!r) continue;
      ranges.set(m.id, r);
      byColor.set(m.color, [...(byColor.get(m.color) ?? []), r]);
    }
    if (supportsPaint()) for (const c of MARK_COLORS) CSS.highlights.set(`sv-hl-${c}`, new Highlight(...(byColor.get(c) ?? [])));
    bump();
  }, [area, marks, ranges, bump]);

  useLayoutEffect(() => { paint(); }, [paint]);
  useEffect(() => {
    const root = area.current;
    if (!root) return;
    // Code tabs swap text in and out; repaint when the content changes.
    let t: ReturnType<typeof setTimeout>;
    const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(paint, 60); });
    mo.observe(root, { childList: true, subtree: true, characterData: true });
    return () => { mo.disconnect(); clearTimeout(t); };
  }, [area, paint]);
  // Unpaint only when the reader goes away. (Clearing in the effect above wiped every highlight
  // right after each add or edit: its cleanup runs after the layout effect has repainted.)
  useEffect(() => () => { if (supportsPaint()) for (const c of MARK_COLORS) CSS.highlights.delete(`sv-hl-${c}`); }, []);

  // Selection inside the notes → the toolbar, just above the selected text.
  useEffect(() => {
    const onUp = () => {
      setTimeout(() => {
        const sel = window.getSelection();
        const root = area.current;
        if (!sel || sel.isCollapsed || !root || !sel.rangeCount) { setTool(null); return; }
        const r = sel.getRangeAt(0);
        if (!root.contains(r.commonAncestorContainer)) { setTool(null); return; }
        const rect = r.getBoundingClientRect();
        setEditing(null);
        setNoteDraft(null);
        let md = "";
        try { md = rangeToMarkdown(r, root); } catch { /* formatting is a nicety; the plain quote still saves */ }
        setTool({ x: rect.left + rect.width / 2, y: rect.top, start: offsetOf(root, r.startContainer, r.startOffset), end: offsetOf(root, r.endContainer, r.endOffset), md });
      }, 0);
    };
    document.addEventListener("pointerup", onUp);
    document.addEventListener("keyup", onUp);
    const close = () => { setTool(null); setEditing(null); };
    window.addEventListener("scroll", close, { passive: true });
    return () => { document.removeEventListener("pointerup", onUp); document.removeEventListener("keyup", onUp); window.removeEventListener("scroll", close); };
  }, [area]);

  const save = (color: MarkColor, note: string | null) => {
    const root = area.current;
    if (!tool || !root) return;
    const anchor = makeAnchor(root.textContent ?? "", tool.start, tool.end);
    const quoteMd = tool.md || null;
    setTool(null);
    setNoteDraft(null);
    window.getSelection()?.removeAllRanges();
    if (!anchor) return;
    const temp: StudyMark = {
      id: `tmp-${++tempId.current}`, topic_id: topicId, kind: "highlight", quote: anchor.quote, prefix: anchor.prefix, suffix: anchor.suffix,
      start_offset: anchor.start, color, resource_id: null, timestamp_seconds: null, note, created_at: "", quote_md: quoteMd,
    };
    setMarks((m) => [...m, temp]);
    start(async () => {
      const r = await addMark({ kind: "highlight", topicId, quote: anchor.quote, prefix: anchor.prefix, suffix: anchor.suffix, start: anchor.start, color, note, quoteMd });
      if (!r.ok) { setMarks((m) => m.filter((x) => x.id !== temp.id)); toast({ kind: "error", title: "Couldn't save the highlight", body: r.error }); return; }
      setMarks((m) => m.map((x) => (x.id === temp.id ? r.data : x)));
    });
  };

  // Click on painted text → edit that highlight.
  const onClick = (e: React.MouseEvent) => {
    if (!window.getSelection()?.isCollapsed) return;
    for (const [id, r] of ranges) {
      for (const rect of r.getClientRects()) {
        if (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom) {
          const m = marks.find((x) => x.id === id);
          setTool(null);
          setNoteDraft(m?.note ?? "");
          setEditing({ x: e.clientX, y: rect.top, id });
          return;
        }
      }
    }
    setEditing(null);
  };

  const current = editing ? marks.find((m) => m.id === editing.id) : undefined;
  const pos = (x: number, y: number) => ({ left: Math.min(Math.max(12, x - 150), window.innerWidth - 312), top: Math.max(12, y - 12) });

  return (
    <>
      <div ref={area} onClick={onClick} data-testid="highlight-area">{children}</div>
      {tool && (
        <div role="toolbar" aria-label="Highlight selection" data-testid="highlight-toolbar" onPointerDown={(e) => { if ((e.target as HTMLElement).tagName !== "TEXTAREA") e.preventDefault(); }}
          className="glass-thick presence fixed z-(--z-popover) w-[300px] -translate-y-full rounded-[var(--radius-menu)] p-2" data-state="open" style={{ ...pos(tool.x, tool.y), ["--origin" as string]: "50% 100%" }}>
          {!available ? (
            <p className="px-1 py-1 text-footnote text-muted">Highlights need a database update first (see the setup notes).</p>
          ) : noteDraft === null ? (
            <div className="flex items-center gap-1.5">
              <Highlighter className="ml-1 size-4 text-muted" aria-hidden />
              {MARK_COLORS.map((c) => (
                <button key={c} type="button" onClick={() => save(c, null)} aria-label={`Highlight ${c}`}
                  className={cn("size-7 rounded-full ring-2 ring-white transition-transform duration-(--dur-fast) hover:scale-110 active:scale-95 dark:ring-white/20", SWATCH[c])} />
              ))}
              <button type="button" onClick={() => setNoteDraft("")} className="ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-footnote font-bold text-ink-soft hover:bg-ink/[0.06] hover:text-ink">
                <StickyNote className="size-4" aria-hidden />Add note
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); save("yellow", noteDraft); }} className="space-y-2 p-1">
              <label htmlFor="hl-note" className="text-caption font-bold text-muted">Note for this highlight</label>
              <textarea id="hl-note" autoFocus rows={3} maxLength={4000} value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} className={cn(inputClass, "resize-none text-sm")} />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setNoteDraft(null)}>Back</Button>
                <Button size="sm" type="submit">Save highlight</Button>
              </div>
            </form>
          )}
        </div>
      )}
      {editing && current && (
        <MarkEditor key={current.id} mark={current} style={pos(editing.x, editing.y)} onClose={() => setEditing(null)} initialNote={noteDraft ?? ""} />
      )}
    </>
  );
}

function MarkEditor({ mark, style, onClose, initialNote }: { mark: StudyMark; style: React.CSSProperties; onClose: () => void; initialNote: string }) {
  const { setMarks } = useHighlights();
  const [note, setNote] = useState(initialNote);
  const [, start] = useTransition();
  const toast = useToast();
  const change = (patch: Partial<StudyMark>, server: Parameters<typeof updateMark>[1]) => {
    const before = mark;
    setMarks((m) => m.map((x) => (x.id === mark.id ? { ...x, ...patch } : x)));
    start(async () => {
      const r = await updateMark(mark.id, server);
      if (!r.ok) { setMarks((m) => m.map((x) => (x.id === mark.id ? before : x))); toast({ kind: "error", title: r.error }); }
    });
  };
  const remove = () => {
    setMarks((m) => m.filter((x) => x.id !== mark.id));
    onClose();
    start(async () => {
      const r = await deleteMark(mark.id);
      if (!r.ok) { setMarks((m) => [...m, mark]); toast({ kind: "error", title: r.error }); }
    });
  };
  return (
    <div role="dialog" aria-label="Edit highlight" className="glass-thick presence fixed z-(--z-popover) w-[300px] -translate-y-full rounded-[var(--radius-menu)] p-3" data-state="open" style={{ ...style, ["--origin" as string]: "50% 100%" }}>
      <div className="mb-2 flex items-center gap-1.5">
        {MARK_COLORS.map((c) => (
          <button key={c} type="button" aria-label={`Make it ${c}`} aria-pressed={mark.color === c} onClick={() => change({ color: c }, { color: c })}
            className={cn("size-6 rounded-full ring-2 transition-transform hover:scale-110", SWATCH[c], mark.color === c ? "ring-ink/60" : "ring-white dark:ring-white/20")} />
        ))}
        <button type="button" onClick={onClose} aria-label="Close" className="ml-auto grid size-7 place-items-center rounded-full text-muted hover:bg-ink/[0.06] hover:text-ink"><X className="size-4" /></button>
      </div>
      <label htmlFor="hl-edit" className="text-caption font-bold text-muted">Note</label>
      <textarea id="hl-edit" rows={3} maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} className={cn(inputClass, "mt-1 resize-none text-sm")} />
      <div className="mt-2 flex justify-between gap-2">
        <Button size="sm" variant="danger" onClick={remove}><Trash2 className="size-3.5" aria-hidden />Remove</Button>
        <Button size="sm" onClick={() => { change({ note: note.trim() || null }, { note: note.trim() || null }); onClose(); }}>Save note</Button>
      </div>
    </div>
  );
}

/** Everything highlighted in this topic, in reading order, with notes and quick navigation. */
export function HighlightList() {
  const { marks, ranges, available } = useHighlights();
  const ordered = [...marks].sort((a, b) => (a.start_offset ?? 0) - (b.start_offset ?? 0));
  const goTo = (id: string) => {
    const r = ranges.get(id);
    if (!r) return;
    const rect = r.getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + rect.top - window.innerHeight / 3, behavior: "smooth" });
  };
  if (!available) return <p className="text-footnote text-muted">Highlighting will be available once the latest database update is applied.</p>;
  if (!ordered.length) return <p className="text-footnote text-muted">Select any text in the notes to highlight it or attach a note. Everything you mark collects in this topic&apos;s Notebook.</p>;
  return (
    <ul className="space-y-2.5" data-testid="highlight-list">
      {ordered.map((m) => (
        <li key={m.id} className="rounded-xl bg-surface-2/80 p-2.5">
          <button type="button" onClick={() => goTo(m.id)} disabled={!ranges.has(m.id)} className="group flex w-full gap-2 text-left disabled:cursor-default">
            <span aria-hidden className={cn("mt-0.5 w-1 shrink-0 self-stretch rounded-full", SWATCH[m.color])} />
            <span className="min-w-0 flex-1">
              <span className="line-clamp-3 text-footnote text-ink">{m.quote}</span>
              {m.note && <span className="mt-1 block text-caption text-ink-soft"><StickyNote className="mr-1 inline size-3" aria-hidden />{m.note}</span>}
              {!ranges.has(m.id) && <span className="mt-1 block text-caption text-muted">Not in the current text (the notes changed or a code tab is hidden).</span>}
            </span>
            {ranges.has(m.id) && <ArrowUpRight className="size-4 shrink-0 text-muted transition-colors group-hover:text-primary-500" aria-label="Go to highlight" />}
          </button>
        </li>
      ))}
    </ul>
  );
}
