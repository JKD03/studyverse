import { nowMs } from "@/lib/clock";
import Link from "next/link";
import { BookOpen, Coffee, Mic, Sparkles, Target } from "lucide-react";
import { getGroupContext, db } from "@/lib/data/session";
import { getCurriculum } from "@/lib/data/curriculum";
import { getAttempts, getStreaks, getXpEvents } from "@/lib/data/progress";
import { Card, CardTitle, EmptyState, PageHeader } from "@/components/ui/primitives";
import { localDay, shortDate } from "@/lib/format";

export const metadata = { title: "Study history" };

type Item = { at: string; icon: "attempt" | "quiz" | "session" | "mock" | "xp"; title: string; detail?: string; href?: string };

export default async function HistoryPage() {
  const { me } = await getGroupContext();
  const supabase = await db();
  const [cur, attempts, xp, streaks, { data: quizzes }, { data: sessions }, { data: mocks }] = await Promise.all([
    getCurriculum(), getAttempts(me.id, { limit: 150 }), getXpEvents([me.id], 150), getStreaks(),
    supabase.from("quiz_attempts").select("topic_id, score_pct, created_at").eq("user_id", me.id).order("created_at", { ascending: false }).limit(60),
    supabase.from("study_sessions").select("goal, duration_minutes, ended_at, status").eq("user_id", me.id).neq("status", "active").order("started_at", { ascending: false }).limit(60),
    supabase.from("mock_interviews").select("id, kind, score_pct, ended_at, status").eq("user_id", me.id).eq("status", "completed").order("ended_at", { ascending: false }).limit(30),
  ]);
  const tz = me.timezone || "UTC";

  const items: Item[] = [
    ...attempts.map((a) => ({ at: a.attempted_at, icon: "attempt" as const, title: `${a.result === "solved" ? "Solved" : a.result === "solved_with_hints" ? "Solved with hints" : a.result === "unmarked" ? "Unmarked solve for" : a.result === "partial" ? "Partially solved" : "Attempted"} ${cur.problemById.get(a.problem_id)?.title ?? a.problem_id}`, detail: a.is_revision ? "revision" : a.independent ? "independent" : undefined, href: `/problems/${a.problem_id}` })),
    ...((quizzes ?? []) as { topic_id: string; score_pct: number; created_at: string }[]).map((q) => ({ at: q.created_at, icon: "quiz" as const, title: `Assessment: ${cur.topicById.get(q.topic_id)?.title}`, detail: `${q.score_pct}%`, href: `/topics/${q.topic_id}/test` })),
    ...((sessions ?? []) as { goal: string | null; duration_minutes: number | null; ended_at: string | null; status: string }[]).filter((s) => s.ended_at).map((s) => ({ at: s.ended_at!, icon: "session" as const, title: `Focus session${s.goal ? ` — ${s.goal}` : ""}`, detail: `${s.duration_minutes ?? 0} min · ${s.status}` })),
    ...((mocks ?? []) as { id: string; kind: string; score_pct: number | null; ended_at: string | null }[]).filter((m) => m.ended_at).map((m) => ({ at: m.ended_at!, icon: "mock" as const, title: `Mock interview (${m.kind.replace("_", " ")})`, detail: `${m.score_pct}%`, href: `/mock-interview/${m.id}` })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const xpByDay = new Map<string, number>();
  for (const e of xp) xpByDay.set(localDay(e.created_at, tz), (xpByDay.get(localDay(e.created_at, tz)) ?? 0) + e.points);
  const groups = new Map<string, Item[]>();
  for (const it of items) {
    const d = localDay(it.at, tz);
    groups.set(d, [...(groups.get(d) ?? []), it]);
  }
  const active = new Set(streaks.activeDays ?? []);
  const days = Array.from({ length: 84 }, (_, i) => localDay(new Date(nowMs() - (83 - i) * 86_400_000), tz));
  const Icon = { attempt: Target, quiz: BookOpen, session: Coffee, mock: Mic, xp: Sparkles };

  return (
    <>
      <PageHeader eyebrow="Progress" title="Study history" subtitle={`Current streak ${streaks.current} · longest ${streaks.longest} · revision streak ${streaks.revisionCurrent}`} />
      <Card className="mb-5">
        <CardTitle>Last 12 weeks</CardTitle>
        <div className="grid grid-flow-col grid-rows-7 gap-1 overflow-x-auto" role="img" aria-label="Activity calendar">
          {days.map((d) => (
            <span key={d} title={`${d}${xpByDay.get(d) ? ` · ${xpByDay.get(d)} XP` : ""}`}
              className={`size-3.5 rounded-[5px] ${active.has(d) ? ((xpByDay.get(d) ?? 0) >= 50 ? "bg-primary-500" : "bg-primary-300") : "bg-surface-2"}`} />
          ))}
        </div>
      </Card>
      {items.length === 0 ? <EmptyState title="No activity yet">Your attempts, assessments, sessions and mocks will appear here.</EmptyState> : (
        <div className="space-y-5">
          {[...groups.entries()].slice(0, 30).map(([day, list]) => (
            <Card key={day}>
              <div className="mb-3 flex items-center justify-between"><h2 className="font-display text-title-3 font-semibold">{shortDate(day + "T12:00:00Z")}</h2>{xpByDay.get(day) ? <span className="text-sm font-bold text-butter-700 dark:text-butter-300">+{xpByDay.get(day)} XP</span> : null}</div>
              <ul className="space-y-2">
                {list.map((it, i) => {
                  const I = Icon[it.icon];
                  const body = <><I className="size-4 shrink-0 text-secondary-500" /><span className="min-w-0 flex-1 truncate">{it.title}</span>{it.detail && <span className="text-xs text-muted">{it.detail}</span>}</>;
                  return <li key={i}>{it.href ? <Link href={it.href} className="flex items-center gap-2 text-sm hover:text-primary-500">{body}</Link> : <div className="flex items-center gap-2 text-sm">{body}</div>}</li>;
                })}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
