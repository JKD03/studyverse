import Link from "next/link";
import { ArrowRight, BookOpen, Code2, LayoutGrid, PlayCircle, SearchX } from "lucide-react";
import { search } from "@/lib/data/search-index";
import { Card, DifficultyBadge, EmptyState, PageHeader } from "@/components/ui/primitives";
import { SearchBox } from "@/components/shell/topbar";
import type { SearchHit } from "@/lib/search";

export const metadata = { title: "Search" };

const GROUPS = [
  { kind: "page", title: "Pages", icon: LayoutGrid },
  { kind: "topic", title: "Topics", icon: BookOpen },
  { kind: "problem", title: "Problems", icon: Code2 },
  { kind: "video", title: "Videos", icon: PlayCircle },
] as const;

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").trim().slice(0, 80);
  const hits = q ? await search(q, 80) : [];
  const by = (kind: SearchHit["kind"]) => hits.filter((h) => h.kind === kind);

  return (
    <>
      <PageHeader title="Search" subtitle={q ? `${hits.length} result${hits.length === 1 ? "" : "s"} for “${q}”` : "Find a topic, a problem, a video or a page."} />
      <SearchBox className="mb-6 max-w-xl" defaultValue={q} />
      {!q ? null : hits.length === 0 ? (
        <EmptyState icon={<SearchX />} title="Nothing matches that">Try a pattern (“sliding window”), a concept (“consistent hashing”) or a problem title.</EmptyState>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {GROUPS.map(({ kind, title, icon: Icon }) => {
            const list = by(kind);
            if (!list.length) return null;
            return (
              <Card key={kind} className={kind === "page" ? "lg:col-span-2" : undefined}>
                <h2 className="mb-3 flex items-center gap-2 font-display text-title-3 font-semibold">
                  <Icon className="size-5 text-primary-500" aria-hidden />{title} <span className="text-callout text-muted">{list.length}</span>
                </h2>
                {kind === "page" ? (
                  <ul className="flex flex-wrap gap-2">
                    {list.map((h) => <li key={h.id}><Link href={h.href} className="glass-chip glass-press inline-flex items-center rounded-full px-3 py-1.5 text-footnote font-bold">{h.title}</Link></li>)}
                  </ul>
                ) : (
                  <ul className="divide-y divide-line">
                    {list.slice(0, 25).map((h) => (
                      <li key={h.id}>
                        <Link href={h.href} className="group flex items-center justify-between gap-3 py-2.5">
                          <span className="min-w-0">
                            <span className="block font-bold text-ink group-hover:text-primary-500">{h.title}</span>
                            <span className="line-clamp-1 text-footnote text-muted">{kind === "topic" ? `${h.meta ?? ""} · ${h.detail}` : h.detail}</span>
                          </span>
                          {kind === "problem" && (h.meta === "easy" || h.meta === "medium" || h.meta === "hard")
                            ? <DifficultyBadge difficulty={h.meta} /> : <ArrowRight className="size-4 shrink-0 text-muted" aria-hidden />}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
