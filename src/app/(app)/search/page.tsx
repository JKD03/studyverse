import Link from "next/link";
import { ArrowRight, BookOpen, Code2, LayoutGrid, SearchX } from "lucide-react";
import { db } from "@/lib/data/session";
import { NAV } from "@/components/shell/nav";
import { Card, DifficultyBadge, EmptyState, PageHeader } from "@/components/ui/primitives";
import { SearchBox } from "@/components/shell/topbar";

export const metadata = { title: "Search" };

/** Escapes LIKE wildcards so a search for "100%" means the text, not a pattern. */
const like = (q: string) => `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`;

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").trim().slice(0, 80);
  const supabase = await db();
  const [topics, problems] = q
    ? await Promise.all([
      supabase.from("topics").select("id, title, summary, track_id").or(`title.ilike.${JSON.stringify(like(q))},summary.ilike.${JSON.stringify(like(q))}`).limit(12),
      supabase.from("problems").select("id, title, difficulty, pattern").or(`title.ilike.${JSON.stringify(like(q))},pattern.ilike.${JSON.stringify(like(q))}`).limit(15),
    ])
    : [{ data: [] }, { data: [] }];
  const needle = q.toLowerCase();
  const pages = q ? NAV.flatMap((g) => g.items).filter((i) => i.label.toLowerCase().includes(needle)) : [];
  const t = (topics.data ?? []) as { id: string; title: string; summary: string }[];
  const p = (problems.data ?? []) as { id: string; title: string; difficulty: "easy" | "medium" | "hard"; pattern: string }[];
  const total = t.length + p.length + pages.length;

  return (
    <>
      <PageHeader title="Search" subtitle={q ? `${total} result${total === 1 ? "" : "s"} for “${q}”` : "Find a topic, a problem or a page."} />
      <SearchBox className="mb-6 max-w-xl sm:hidden" />
      {!q ? null : total === 0 ? (
        <EmptyState icon={<SearchX />} title="Nothing matches that">Try a pattern (“sliding window”), a concept (“consistent hashing”) or a problem title.</EmptyState>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {pages.length > 0 && (
            <Card className="lg:col-span-2">
              <h2 className="mb-3 flex items-center gap-2 font-display text-title-3 font-semibold"><LayoutGrid className="size-5 text-primary-500" aria-hidden />Pages</h2>
              <ul className="flex flex-wrap gap-2">
                {pages.map(({ href, label, icon: Icon }) => (
                  <li key={href}><Link href={href} className="glass-chip glass-press inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-footnote font-bold"><Icon className="size-4 text-primary-500" aria-hidden />{label}</Link></li>
                ))}
              </ul>
            </Card>
          )}
          <Card>
            <h2 className="mb-3 flex items-center gap-2 font-display text-title-3 font-semibold"><BookOpen className="size-5 text-primary-500" aria-hidden />Topics <span className="text-callout text-muted">{t.length}</span></h2>
            {t.length === 0 ? <p className="text-callout text-muted">No topics match.</p> : (
              <ul className="divide-y divide-line">
                {t.map((x) => (
                  <li key={x.id}><Link href={`/topics/${x.id}`} className="group flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0"><span className="block font-bold text-ink group-hover:text-primary-500">{x.title}</span><span className="line-clamp-1 text-footnote text-muted">{x.summary}</span></span>
                    <ArrowRight className="size-4 shrink-0 text-muted" aria-hidden />
                  </Link></li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <h2 className="mb-3 flex items-center gap-2 font-display text-title-3 font-semibold"><Code2 className="size-5 text-primary-500" aria-hidden />Problems <span className="text-callout text-muted">{p.length}</span></h2>
            {p.length === 0 ? <p className="text-callout text-muted">No problems match.</p> : (
              <ul className="divide-y divide-line">
                {p.map((x) => (
                  <li key={x.id}><Link href={`/problems/${x.id}`} className="group flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0"><span className="block font-bold text-ink group-hover:text-primary-500">{x.title}</span><span className="text-footnote text-muted">{x.pattern}</span></span>
                    <DifficultyBadge difficulty={x.difficulty} />
                  </Link></li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
