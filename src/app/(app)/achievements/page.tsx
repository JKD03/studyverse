import { getGroupContext, db } from "@/lib/data/session";
import { AchievementIcon } from "@/components/icons";
import { CharacterSvg } from "@/components/characters/character-svg";
import { Lock } from "lucide-react";
import { Card, PageHeader, ProgressBar, cn } from "@/components/ui/primitives";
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
      <PageHeader eyebrow="Progress" title="Achievements" subtitle="Awarded by the server when the evidence exists, so every badge here was earned." />
      <div className="mb-7 max-w-md">
        <p className="mb-1.5 flex justify-between text-footnote font-bold"><span>You&apos;ve unlocked {mineCount} of {list.length}</span><span className="tabular-nums text-muted">{list.length ? Math.round((mineCount * 100) / list.length) : 0}%</span></p>
        <ProgressBar value={mineCount} max={list.length} tone="butter" label="Achievements unlocked" />
      </div>
      {Object.keys(CATEGORY).map((cat) => {
        const items = list.filter((d) => d.category === cat);
        if (!items.length) return null;
        return (
          <section key={cat} className="mb-6">
            <h2 className="mb-3 text-sm font-bold text-muted">{CATEGORY[cat]}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((d) => {
                const who = got.get(d.id);
                const mine = who?.get(ctx.me.id);
                return (
                  <Card key={d.id} className={cn("flex gap-3", !mine && "bg-surface-2/60 shadow-none")}>
                    <span className={cn("relative grid size-12 shrink-0 place-items-center rounded-2xl",
                      mine ? "bg-gradient-to-br from-butter-100 to-primary-100 text-butter-700 shadow-[inset_0_1px_0_rgb(255_255_255/0.8),0_2px_8px_-2px_rgb(217_160_44/0.35)] dark:from-butter-700/40 dark:to-primary-700/30 dark:text-butter-100"
                        : "border border-dashed border-line-strong text-muted")}>
                      <AchievementIcon name={d.icon} className="size-6" />
                      {!mine && <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center rounded-full bg-surface text-muted shadow-soft"><Lock className="size-3" aria-label="Locked" /></span>}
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
