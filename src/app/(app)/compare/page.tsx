import Link from "next/link";
import { Crown } from "lucide-react";
import { getCurriculum } from "@/lib/data/curriculum";
import { getGroupContext } from "@/lib/data/session";
import { getCompareGrid, type CompareCell } from "@/lib/data/progress";
import { topicLeader } from "@/lib/leaders";
import { CharacterSvg } from "@/components/characters/character-svg";
import { Card, EmptyState, PageHeader, StateBadge } from "@/components/ui/primitives";

export const metadata = { title: "Topic comparison" };

export default async function ComparePage({ searchParams }: PageProps<"/compare">) {
  const sp = await searchParams;
  const ctx = await getGroupContext();
  const [cur, grid] = await Promise.all([getCurriculum(), getCompareGrid()]);
  const trackFilter = typeof sp.track === "string" ? sp.track : "dsa";
  const cell = new Map<string, CompareCell>();
  for (const c of grid) cell.set(`${c.user_id}:${c.topic_id}`, c);
  const empty = (userId: string, topicId: string): CompareCell => ({ user_id: userId, topic_id: topicId, state: "not_started", mastery_score: 0, xp: 0, solved: 0, independent_solved: 0 });
  const members = ctx.members;
  const tally: Record<string, number> = Object.fromEntries(members.map((m) => [m.id, 0]));
  for (const t of cur.topics) {
    const leader = topicLeader(members.map((m) => cell.get(`${m.id}:${t.id}`) ?? empty(m.id, t.id)));
    if (leader) tally[leader]++;
  }
  const topics = cur.topicsByTrack(trackFilter);

  return (
    <>
      <PageHeader eyebrow="Together" title="Topic-by-topic comparison"
        subtitle="Leaders are decided by learning state and mastery first, then independent solves, then XP." />
      {!ctx.partner && <div className="mb-5"><EmptyState title="Invite your partner to compare">You&apos;ll see both of you side by side here.</EmptyState></div>}
      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        {members.map((m) => (
          <Card key={m.id} className="flex items-center gap-4">
            <CharacterSvg id={m.avatar_id} size={60} accessory={m.cosmetics?.accessory} />
            <div><p className="font-display text-title-3 font-semibold">{m.id === ctx.me.id ? "You" : m.display_name}</p><p className="text-sm text-muted">Leading {tally[m.id]} topics</p></div>
          </Card>
        ))}
      </div>
      <nav aria-label="Track" className="mb-4 flex flex-wrap gap-1.5">
        {cur.tracks.map((t) => (
          <Link key={t.id} href={`/compare?track=${t.id}`} aria-current={t.id === trackFilter ? "page" : undefined}
            className={`rounded-full px-3.5 py-2 text-sm font-semibold transition-colors ${t.id === trackFilter ? "accent-fill" : "bg-surface-2 text-ink-soft hover:text-ink"}`}>
            {t.code} · {t.title}
          </Link>
        ))}
      </nav>
      <div className="sheet overflow-x-auto rounded-[var(--radius-card)]">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-surface-2 text-left text-xs font-bold text-muted">
            <tr>
              <th scope="col" className="px-4 py-2.5">Topic</th>
              {members.map((m) => <th key={m.id} scope="col" className="px-3 py-2.5">{m.id === ctx.me.id ? "You" : m.display_name}</th>)}
              <th scope="col" className="px-3 py-2.5">Leader</th>
            </tr>
          </thead>
          <tbody>
            {topics.map((t) => {
              const cells = members.map((m) => cell.get(`${m.id}:${t.id}`) ?? empty(m.id, t.id));
              const leader = topicLeader(cells);
              return (
                <tr key={t.id} className="border-t border-line">
                  <td className="px-4 py-2.5"><Link href={`/topics/${t.id}/compete`} className="font-bold hover:text-primary-500">{t.title}</Link></td>
                  {cells.map((c) => (
                    <td key={c.user_id} className="px-3 py-2.5">
                      <StateBadge state={c.state} />
                      <p className="mt-1 text-xs text-muted">mastery {c.mastery_score} · {c.solved} solved · {c.xp} XP</p>
                    </td>
                  ))}
                  <td className="px-3 py-2.5">
                    {leader ? (
                      <span className="inline-flex items-center gap-1.5 font-bold">
                        <Crown className="size-4 fill-butter-300 text-butter-500" aria-hidden />
                        {leader === ctx.me.id ? "You" : members.find((m) => m.id === leader)?.display_name}
                      </span>
                    ) : <span className="text-muted">—</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
