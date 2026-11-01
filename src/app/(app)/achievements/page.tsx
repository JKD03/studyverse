import { getGroupContext, db } from "@/lib/data/session";
import { AchievementIcon } from "@/components/icons";
import { CharacterSvg } from "@/components/characters/character-svg";
import { Card, PageHeader, cn } from "@/components/ui/primitives";
import { shortDate } from "@/lib/format";
import type { Achievement } from "@/lib/types";

export const metadata = { title: "Achievements" };

const CATEGORY: Record<string, string> = {
  practice: "Practice", mastery: "Mastery", consistency: "Consistency", revision: "Revision", focus: "Focus", interview: "Interview", together: "Together",
};

export default async function AchievementsPage() {
  const ctx = await getGroupContext();
  const supabase = await db();
  const [{ data: defs }, { data: awards }] = await Promise.all([
    supabase.from("achievements").select("*").order("sort_order"),
    supabase.from("user_achievements").select("user_id, achievement_id, awarded_at").in("user_id", ctx.members.map((m) => m.id)),
  ]);
  const got = new Map<string, Map<string, string>>();
  for (const a of (awards ?? []) as { user_id: string; achievement_id: string; awarded_at: string }[]) {
    if (!got.has(a.achievement_id)) got.set(a.achievement_id, new Map());
    got.get(a.achievement_id)!.set(a.user_id, a.awarded_at);
  }
  const list = (defs ?? []) as Achievement[];
  const mineCount = list.filter((d) => got.get(d.id)?.has(ctx.me.id)).length;

  return (
    <>
      <PageHeader eyebrow="Progress" title="Achievements" subtitle={`You've unlocked ${mineCount} of ${list.length}. Achievements are awarded by the server when the evidence exists.`} />
      {Object.keys(CATEGORY).map((cat) => {
        const items = list.filter((d) => d.category === cat);
        if (!items.length) return null;
        return (
          <section key={cat} className="mb-6">
            <h2 className="mb-3 text-xs font-extrabold uppercase tracking-[0.16em] text-muted">{CATEGORY[cat]}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((d) => {
                const who = got.get(d.id);
                const mine = who?.get(ctx.me.id);
                return (
                  <Card key={d.id} className={cn("flex gap-3", !mine && "opacity-70")}>
                    <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", mine ? "bg-butter-100 text-butter-700" : "bg-surface-2 text-muted")}>
                      <AchievementIcon name={d.icon} className="size-6" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold">{d.title}</p>
                      <p className="text-sm text-muted">{d.description}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                        <span className="font-bold text-butter-700">+{d.xp_reward} XP</span>
                        {ctx.members.map((m) => who?.get(m.id) ? (
                          <span key={m.id} className="flex items-center gap-1"><CharacterSvg id={m.avatar_id} size={18} />{m.id === ctx.me.id ? "You" : m.display_name} · {shortDate(who.get(m.id)!)}</span>
                        ) : null)}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </section>
        );
      })}
    </>
  );
}
