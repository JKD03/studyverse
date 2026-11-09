// Study marks: highlights in topic notes and saved videos. Anchoring is pure string work so it can
// be tested; the reader turns offsets into DOM ranges.

export const MARK_COLORS = ["yellow", "pink", "blue", "green"] as const;
export type MarkColor = (typeof MARK_COLORS)[number];

export interface StudyMark {
  id: string;
  topic_id: string;
  kind: "highlight" | "video";
  quote: string | null;
  /** The selection as Markdown, so the notebook shows it formatted. Null for older highlights. */
  quote_md?: string | null;
  prefix: string | null;
  suffix: string | null;
  start_offset: number | null;
  color: MarkColor;
  resource_id: string | null;
  timestamp_seconds: number | null;
  note: string | null;
  created_at: string;
}

export interface Anchor { quote: string; prefix: string; suffix: string; start: number }

const CONTEXT = 32;

/** Records a selection [start, end) of `text` with a little surrounding context. */
export function makeAnchor(text: string, start: number, end: number): Anchor | null {
  const raw = text.slice(start, end);
  const lead = raw.length - raw.trimStart().length;
  const quote = raw.trim();
  if (!quote) return null;
  const s = start + lead;
  return { quote: quote.slice(0, 2000), prefix: text.slice(Math.max(0, s - CONTEXT), s), suffix: text.slice(s + quote.length, s + quote.length + CONTEXT), start: s };
}

/** Characters that agree, counting outwards from the quote. */
function agree(a: string, b: string, fromEnd: boolean) {
  let n = 0;
  for (let i = 1; i <= Math.min(a.length, b.length); i++) {
    const x = fromEnd ? a[a.length - i] : a[i - 1];
    const y = fromEnd ? b[b.length - i] : b[i - 1];
    if (x !== y) break;
    n++;
  }
  return n;
}

/**
 * Finds a saved highlight in (possibly edited) text: the stored offset if it still holds the same
 * words, otherwise the occurrence whose surrounding text matches best. Null if the words are gone.
 */
export function locate(text: string, a: Pick<Anchor, "quote" | "prefix" | "suffix"> & { start: number | null }): [number, number] | null {
  const { quote } = a;
  if (!quote) return null;
  if (a.start !== null && text.slice(a.start, a.start + quote.length) === quote) return [a.start, a.start + quote.length];
  let best: [number, number] | null = null;
  let bestScore = -1;
  for (let i = text.indexOf(quote); i !== -1; i = text.indexOf(quote, i + 1)) {
    const score = agree(text.slice(0, i), a.prefix, true) + agree(text.slice(i + quote.length), a.suffix, false);
    if (score > bestScore) { bestScore = score; best = [i, i + quote.length]; }
  }
  return best;
}

/** YouTube links jump to the saved moment; other platforms open at the start. */
export function atTime(url: string, seconds: number | null) {
  if (seconds === null || !/youtube\.com\/watch|youtu\.be\//.test(url)) return url;
  const u = new URL(url);
  u.searchParams.set("t", `${seconds}s`);
  return u.toString();
}

export const formatTimestamp = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** "1:05", "65", "1:02:03" → seconds; empty → null; anything else → NaN. */
export function parseTimestamp(input: string): number | null {
  const v = input.trim();
  if (!v) return null;
  if (!/^\d+(:\d{1,2}){0,2}$/.test(v)) return Number.NaN;
  return v.split(":").map(Number).reduce((acc, n) => acc * 60 + n, 0);
}

/** A highlight as a Markdown blockquote, keeping its formatting when it was saved with it. */
function blockquote(m: StudyMark) {
  if (m.quote_md) return m.quote_md.split("\n").map((l) => `> ${l}`.trimEnd()).join("\n");
  return `> ${m.quote?.replace(/\n+/g, " ")}`;
}

/** The notebook as Markdown: highlights in reading order, then saved videos. */
export function notebookMarkdown(topics: { id: string; title: string }[], marks: StudyMark[], videoTitle: (id: string) => { title: string; url: string } | undefined) {
  const out: string[] = ["# Study notebook", ""];
  for (const t of topics) {
    const mine = marks.filter((m) => m.topic_id === t.id);
    if (!mine.length) continue;
    out.push(`## ${t.title}`, "");
    const hl = mine.filter((m) => m.kind === "highlight").sort((a, b) => (a.start_offset ?? 0) - (b.start_offset ?? 0));
    if (hl.length) {
      out.push("### Highlights", "");
      for (const m of hl) out.push(blockquote(m), ...(m.note ? ["", `Note: ${m.note}`] : []), "");
    }
    const vids = mine.filter((m) => m.kind === "video");
    if (vids.length) {
      out.push("### Videos", "");
      for (const m of vids) {
        const v = m.resource_id ? videoTitle(m.resource_id) : undefined;
        const at = m.timestamp_seconds !== null ? ` at ${formatTimestamp(m.timestamp_seconds)}` : "";
        out.push(`- [${v?.title ?? "Video"}](${v?.url ?? ""})${at}${m.note ? `: ${m.note}` : ""}`);
      }
      out.push("");
    }
  }
  return out.join("\n");
}
