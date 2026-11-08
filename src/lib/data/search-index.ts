import "server-only";
import { getCurriculum, getResources } from "./curriculum";
import { NAV } from "@/components/shell/nav-items";
import { searchDocs, type SearchDoc } from "@/lib/search";

/** Everything searchable: topics, problems, videos and app pages, from the cached catalog. */
async function docs(): Promise<SearchDoc[]> {
  const [cur, resources] = await Promise.all([getCurriculum(), getResources()]);
  return [
    ...NAV.flatMap((g) => g.items).map((i) => ({ kind: "page" as const, id: i.href, title: i.label, detail: g(i.href), href: i.href })),
    ...cur.topics.map((t) => ({
      kind: "topic" as const, id: t.id, title: t.title, detail: t.summary, href: `/topics/${t.id}`, meta: cur.trackById.get(t.track_id)?.title,
    })),
    ...cur.problems.map((p) => ({
      kind: "problem" as const, id: p.id, title: p.title, detail: `${p.pattern} ${p.tags.join(" ")}`, href: `/problems/${p.id}`, meta: p.difficulty,
    })),
    ...resources.filter((r) => r.kind === "video" || r.kind === "playlist").map((r) => ({
      kind: "video" as const, id: r.id, title: r.title, detail: `${r.instructor} ${r.platform}`,
      href: r.topic_id ? `/topics/${r.topic_id}/watch` : "/videos", meta: r.instructor,
    })),
  ];
  function g(href: string) { return NAV.find((x) => x.items.some((i) => i.href === href))?.group ?? ""; }
}

export async function search(query: string, limit?: number) {
  return searchDocs(await docs(), query.slice(0, 80), limit);
}
