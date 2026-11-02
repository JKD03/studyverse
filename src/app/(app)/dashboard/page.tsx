import { nowMs } from "@/lib/clock";
import { BookOpen, ClipboardCheck, Code2, Mic } from "lucide-react";
import { getGroupContext, db } from "@/lib/data/session";
import { getCurriculum } from "@/lib/data/curriculum";
import { getChallenges, getCompareGrid, getLeaderboard, getProgress, getRevisionQueue, isoWeekStart, statesFor } from "@/lib/data/progress";
import { recommendTopics, suggestWorkload } from "@/lib/recommendations";
import { metricLeader, topicLeader } from "@/lib/leaders";
import { levelProgress } from "@/lib/xp";
import { greeting, localDay, plural, relativeTime } from "@/lib/format";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import type { DashboardData } from "@/components/dashboard/types";
import { MilestoneWatcher } from "@/components/avatars/buddy";
import { cosmetics } from "../../../../content/catalog";
import { characterById } from "@/lib/characters";
import { behaviorFor } from "@/lib/avatars/behaviors";
import type { Achievement, Attempt, LearningState, StudySession } from "@/lib/types";

export const metadata = { title: "Dashboard" };

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const sp = await searchParams;
  const ctx = await getGroupContext();
  const { me, partner } = ctx;
  const tz = me.timezone || "UTC";
  const ids = ctx.members.map((m) => m.id);
  const supabase = await db();
  const since = new Date(nowMs() - 8 * 86_400_000).toISOString();

  const [cur, board, progress, revisions, challenges, grid, achievementsRes, recentAwards, attemptsRes, sessionsRes, partnerSessionRes, myActiveRes] = await Promise.all([
    getCurriculum(),
    getLeaderboard(),
    getProgress(ids),
    getRevisionQueue(me.id),
    getChallenges(),
    getCompareGrid(),
    supabase.from("achievements").select("*"),
    supabase.from("user_achievements").select("user_id, achievement_id, awarded_at").in("user_id", ids).order("awarded_at", { ascending: false }).limit(6),
    supabase.from("problem_attempts").select("problem_id, result, attempted_at, is_revision, independent").eq("user_id", me.id).gte("attempted_at", since),
    supabase.from("study_sessions").select("duration_minutes, ended_at, status").eq("user_id", me.id).eq("status", "completed").gte("ended_at", since),
    partner ? supabase.from("study_sessions").select("*").eq("user_id", partner.id).eq("status", "active").maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("study_sessions").select("*").eq("user_id", me.id).eq("status", "active").maybeSingle(),
  ]);

  const achievements = new Map(((achievementsRes.data ?? []) as Achievement[]).map((a) => [a.id, a]));
  const myRow = board.find((r) => r.user_id === me.id);
  const partnerRow = partner ? board.find((r) => r.user_id === partner.id) : undefined;
  const myStates = statesFor(progress, me.id);
  const lvl = levelProgress(myRow?.lifetime_xp ?? 0);

  // Curriculum completion
  const doneStates: LearningState[] = ["completed", "mastered"];
  const totalTopics = cur.topics.length;
  const myDone = cur.topics.filter((t) => doneStates.includes(myStates[t.id] ?? "not_started")).length;

  // Recommendations
  const recs = recommendTopics(cur.topics, cur.prereqs, myStates, 3);
  const now = nowMs();
  const overdue = revisions.filter((r) => new Date(r.due_at).getTime() < now - 86_400_000).length;
  const dueToday = revisions.filter((r) => new Date(r.due_at).getTime() <= now).length - overdue;
  const workload = suggestWorkload({ dailyGoalMinutes: me.preferences.dailyGoalMinutes, overdueRevisions: overdue, dueTodayRevisions: Math.max(0, dueToday) });

  // Daily quests (progress is derived from real activity; rewards come from the activities themselves)
  const today = localDay(new Date(), tz);
  const attempts = (attemptsRes.data ?? []) as Pick<Attempt, "problem_id" | "result" | "attempted_at" | "is_revision" | "independent">[];
  const todays = attempts.filter((a) => localDay(a.attempted_at, tz) === today);
  const solvedToday = new Set(todays.filter((a) => a.result === "solved" || a.result === "solved_with_hints").map((a) => a.problem_id)).size;
  const revisedToday = todays.filter((a) => a.is_revision).length;
  const sessions = (sessionsRes.data ?? []) as Pick<StudySession, "duration_minutes" | "ended_at">[];
  const focusToday = sessions.filter((s) => s.ended_at && localDay(s.ended_at, tz) === today).reduce((s, x) => s + (x.duration_minutes ?? 0), 0);
  const readToday = progress.filter((p) => p.user_id === me.id && p.notes_read_at && localDay(p.notes_read_at, tz) === today).length;
  const quests = [
    { label: `Solve ${workload.problems} problem${workload.problems > 1 ? "s" : ""}`, value: solvedToday, target: workload.problems, href: "/problems" },
    { label: revisions.length ? `Clear ${Math.max(1, workload.reviewCount)} revision${workload.reviewCount > 1 ? "s" : ""}` : "Read one topic's notes",
      value: revisions.length ? revisedToday : readToday, target: revisions.length ? Math.max(1, workload.reviewCount) : 1, href: revisions.length ? "/revision" : "/roadmap" },
    { label: "25 minutes of focus", value: focusToday, target: 25, href: "/study-room" },
  ];

  // Weekly goals
  const weekStart = isoWeekStart().getTime();
  const weekSolved = new Set(attempts.filter((a) => new Date(a.attempted_at).getTime() >= weekStart && (a.result === "solved" || a.result === "solved_with_hints")).map((a) => a.problem_id)).size;
  const weekFocus = sessions.filter((s) => s.ended_at && new Date(s.ended_at).getTime() >= weekStart).reduce((s, x) => s + (x.duration_minutes ?? 0), 0);
  const weeklyProblemGoal = me.preferences.weeklyProblemGoal ?? 15;
  const weeklyFocusGoal = (me.preferences.dailyGoalMinutes ?? 90) * 5;

  // Leaders
  const weeklyLeader = metricLeader(board, (r) => r.weekly_xp);
  const lifetimeLeader = metricLeader(board, (r) => r.lifetime_xp);
  const byTopic = new Map<string, typeof grid>();
  for (const cell of grid) byTopic.set(cell.topic_id, [...(byTopic.get(cell.topic_id) ?? []), cell]);
  let myLeads = 0, partnerLeads = 0;
  for (const cells of byTopic.values()) {
    const leader = topicLeader(cells);
    if (leader === me.id) myLeads++;
    else if (partner && leader === partner.id) partnerLeads++;
  }
  const nameOf = (id: string | null) => (id === me.id ? "You" : id && partner && id === partner.id ? partner.display_name : null);

  const partnerSession = partnerSessionRes.data as StudySession | null;
  const myActive = (myActiveRes.data ?? null) as StudySession | null;
  const lastTopicId = progress.filter((p) => p.user_id === me.id).sort((a, b) => b.last_activity_at.localeCompare(a.last_activity_at))[0]?.topic_id;
  const lastTopic = lastTopicId ? cur.topicById.get(lastTopicId) : undefined;
  const due = revisions.filter((r) => new Date(r.due_at).getTime() <= now);
  const dueByTopic = new Map<string, number>();
  for (const r of due) {
    const id = r.topic_id ?? (r.problem_id ? cur.topicOfProblem[r.problem_id] : null);
    if (id) dueByTopic.set(id, (dueByTopic.get(id) ?? 0) + 1);
  }
  const character = characterById(me.avatar_id);
  const behavior = behaviorFor(me.avatar_id);
  const next = recs[0];
  const nextTrack = next ? cur.tracks.find((t) => t.id === next.track_id) : undefined;

  const data: DashboardData = {
    me: {
      id: me.id, name: me.display_name, avatarId: me.avatar_id ?? "bunny", accessory: me.cosmetics?.accessory ?? null,
      decor: me.cosmetics?.decor ?? [], animated: me.preferences.enable3d !== false, reducedMotion: !!me.preferences.reducedMotion,
    },
    greeting: greeting(tz),
    character: { name: character.name, personality: behavior.personality },
    studying: myActive ? { goal: myActive.goal ?? null } : null,
    level: { level: lvl.level, current: lvl.current, needed: lvl.needed, xp: myRow?.lifetime_xp ?? 0 },
    streak: { current: myRow?.current_streak ?? 0, best: myRow?.longest_streak ?? 0 },
    roadmap: { done: myDone, total: totalTopics },
    next: next ? { id: next.id, title: next.title, reason: next.reason, track: nextTrack && { code: nextTrack.code, title: nextTrack.title, color: nextTrack.color } } : null,
    moreRecs: recs.slice(1).map((t) => ({ id: t.id, title: t.title, reason: t.reason })),
    plan: `Today's plan: ${workload.reviewCount ? `${plural(workload.reviewCount, "review")}, ` : ""}${plural(workload.problems, "problem")} and about ${workload.readingMinutes} minutes of reading.`,
    quests,
    quick: [
      { href: lastTopic ? `/topics/${lastTopic.id}/read` : "/roadmap", icon: BookOpen, label: "Last lesson", meta: lastTopic?.title ?? "Pick a topic" },
      { href: next ? `/topics/${next.id}/practice` : "/problems", icon: Code2, label: "Practise", meta: `${myRow?.solved ?? 0} solved` },
      { href: "/assess", icon: ClipboardCheck, label: "Take a test", meta: "Quick, timed or mock" },
      { href: "/mock-interview", icon: Mic, label: "Mock interview", meta: "With your partner" },
    ],
    tracks: cur.tracks.map((t) => {
      const topics = cur.topicsByTrack(t.id);
      return { id: t.id, code: t.code, title: t.title, color: t.color, done: topics.filter((x) => doneStates.includes(myStates[x.id] ?? "not_started")).length, total: topics.length };
    }),
    revision: {
      dueNow: due.length, overdue,
      topics: [...dueByTopic.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id, count]) => ({ id, title: cur.topicById.get(id)?.title ?? id, count })),
    },
    week: { solved: weekSolved, solvedGoal: weeklyProblemGoal, focus: weekFocus, focusGoal: weeklyFocusGoal },
    partner: partner ? {
      name: partner.display_name, avatarId: partner.avatar_id, accessory: partner.cosmetics?.accessory ?? null, level: partnerRow?.level ?? 1,
      studying: partnerSession ? { goal: partnerSession.goal ?? null } : null, weekXp: partnerRow?.weekly_xp ?? 0,
    } : null,
    myWeekXp: myRow?.weekly_xp ?? 0,
    leads: { weekly: nameOf(weeklyLeader), lifetime: nameOf(lifetimeLeader), myTopics: myLeads, partnerTopics: partnerLeads },
    challenges: challenges.filter((c) => c.scope === "shared").slice(0, 2).map((c) => ({
      id: c.id, title: c.title, description: c.description, progress: c.groupProgress, target: c.target, xpReward: c.xpReward, endsAt: c.endsAt,
    })),
    achievements: ((recentAwards.data ?? []) as { user_id: string; achievement_id: string; awarded_at: string }[]).slice(0, 4).map((a) => {
      const def = achievements.get(a.achievement_id);
      const who = ctx.members.find((m) => m.id === a.user_id);
      return { key: a.user_id + a.achievement_id, title: def?.title ?? a.achievement_id, icon: def?.icon ?? "star", who: who?.id === me.id ? "You" : who?.display_name ?? "Partner", when: relativeTime(a.awarded_at) };
    }),
  };

  return (
    <>
      <MilestoneWatcher userId={me.id} level={lvl.level} streak={myRow?.current_streak ?? 0}
        unlocks={cosmetics.filter((c) => c.unlockLevel === lvl.level).map((c) => c.name)} />
      {sp.joined === "1" && (
        <p role="status" className="mb-5 rounded-2xl bg-mint-100 px-4 py-3 font-semibold text-mint-700">
          You joined the group. Welcome to your shared study world.
        </p>
      )}
      <DashboardView d={data} />
    </>
  );
}
