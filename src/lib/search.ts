// Catalog search, run in memory over the cached curriculum: no SQL pattern strings to get wrong,
// and the same results for the live dropdown and the full search page.

export interface SearchDoc {
  kind: "topic" | "problem" | "video" | "page";
  id: string;
  title: string;
  /** Secondary text that also matches (topic summary, problem pattern, video instructor). */
  detail: string;
  href: string;
  meta?: string;
}

export interface SearchHit extends SearchDoc { score: number }

const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9+#]+/g, " ").trim();

/**
 * Every query word must appear in the title or the detail. Title matches outrank detail
 * matches; whole-title, prefix and word-start matches rank highest.
 */
export function searchDocs(docs: SearchDoc[], query: string, limit = 50): SearchHit[] {
  const q = norm(query);
  if (!q) return [];
  const words = q.split(" ");
  const hits: SearchHit[] = [];
  for (const d of docs) {
    const title = norm(d.title);
    const detail = norm(d.detail);
    if (!words.every((w) => title.includes(w) || detail.includes(w))) continue;
    let score = 0;
    if (title === q) score += 100;
    else if (title.startsWith(q)) score += 60;
    else if (title.includes(q)) score += 40;
    for (const w of words) {
      if (title.split(" ").some((t) => t.startsWith(w))) score += 12;
      else if (title.includes(w)) score += 6;
      else score += 2;
    }
    score += { page: 4, topic: 3, problem: 1, video: 0 }[d.kind];
    hits.push({ ...d, score });
  }
  return hits.sort((a, b) => b.score - a.score || a.title.length - b.title.length).slice(0, limit);
}
