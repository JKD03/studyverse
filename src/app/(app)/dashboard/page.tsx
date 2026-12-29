import { nowMs } from "@/lib/clock";
import {
  Award, BarChart3, BookOpen, CalendarClock, ClipboardCheck, Code2, Coffee, Flame, Gauge, Library, Map as MapIcon, Mic, Sparkles, Target, Timer,
} from "lucide-react";
import { getGroupContext, db } from "@/lib/data/session";
import { getCurriculum } from "@/lib/data/curriculum";
import { getChallenges, getLeaderboard, getProgress, getRevisionQueue, isoWeekStart, statesFor } from "@/lib/data/progress";
import { getCompetition } from "@/lib/data/competition";
import { recommendTopics, suggestWorkload } from "@/lib/recommendations";
import { levelProgress } from "@/lib/xp";
import { greeting, localDay, plural, relativeTime } from "@/lib/format";
import { dashboardPrefs } from "@/lib/theme";
import { PrankInbox } from "@/components/competition/pranks";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import type { DashboardData } from "@/components/dashboard/types";
import { MilestoneWatcher } from "@/components/avatars/buddy";
import { cosmetics } from "../../../../content/catalog";
import type { Achievement, Attempt, LearningState, StudySession } from "@/lib/types";

export const metadata = { title: "Dashboard" };

/** What a partner's XP event means in words, for the activity feed. */
const ACTIVITY: Record<string, string> = {
  solve_easy: "Solved an easy problem", solve_medium: "Solved a medium problem", solve_hard: "Solved a hard problem",
  assisted_easy: "Solved an easy problem with hints", assisted_medium: "Solved a medium problem with hints", assisted_hard: "Solved a hard problem with hints",
  revision_success: "Passed a revision", quiz_pass: "Passed a topic test", quiz_perfect: "Aced a topic test", personal_best: "Beat a personal best",
  mastery_test: "Passed a mastery test", track_test: "Passed a track assessment", mixed_test: "Passed a mixed interview test",
  question_review: "Reviewed a missed question", mock_complete: "Finished a mock interview", mock_review: "Reviewed your mock interview",
  notes_read: "Read a topic's notes", session_complete: "Finished a focus session", topic_complete: "Completed a topic",
  topic_mastered: "Mastered a topic", duo_topic: "Completed a topic you both finished", challenge: "Claimed a challenge", achievement: "Unlocked an achievement",
};

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const sp = await searchParams;
  const ctx = await getGroupContext();
  const { me, partner } = ctx;
  const tz = me.timezone || "UTC";
  const ids = ctx.members.map((m) => m.id);
  const supabase = await db();
  const now = nowMs();
  const since = new Date(now - 8 * 86_400_000).toISOString();
  const weekStart = isoWeekStart(new Date(now)).getTime();

  const [cur, board, progress, revisions, challenges, achievementsRes, recentAwards, attemptsRes, sessionsRes, partnerSessionRes, myActiveRes, partnerXpRes, assessRes] = await Promise.all([
    getCurriculum(),
    getLeaderboard(),
    getProgress(ids),
    getRevisionQueue(me.id),
    getChallenges(),
    supabase.from("achievements").select("*"),
    supabase.from("user_achievements").select("user_id, achievement_id, awarded_at").in("user_id", ids).order("awarded_at", { ascending: false }).limit(6),
    supabase.from("problem_attempts").select("problem_id, result, attempted_at, is_revision, independent").eq("user_id", me.id).gte("attempted_at", since),
    supabase.from("study_sessions").select("duration_minutes, ended_at, status").eq("user_id", me.id).eq("status", "completed").gte("ended_at", since),
    partner ? supabase.from("study_sessions").select("*").eq("user_id", partner.id).eq("status", "active").maybeSingle() : Promise.resolve({ data: null }),
    supabase.from("study_sessions").select("*").eq("user_id", me.id).eq("status", "active").maybeSingle(),
    partner ? supabase.from("xp_events").select("id, event_type, created_at").eq("user_id", partner.id).gte("created_at", since).order("created_at", { ascending: false }).limit(5)
      : Promise.resolve({ data: [] }),
    supabase.from("assessments").select("id", { count: "exact", head: true }).eq("user_id", me.id).eq("status", "submitted"),
  ]);

  const competition = await getCompetition({ members: ctx.members, meId: me.id, board, progress, cur, now: new Date(now) });
  const achievements = new Map(((achievementsRes.data ?? []) as Achievement[]).map((a) => [a.id, a]));
  const myRow = board.find((r) => r.user_id === me.id);
  const partnerRow = partner ? board.find((r) => r.user_id === partner.id) : undefined;
  const myStates = statesFor(progress, me.id);
  const lvl = levelProgress(myRow?.lifetime_xp ?? 0);
  const doneStates: LearningState[] = ["completed", "mastered"];
  const myDone = cur.topics.filter((t) => doneStates.includes(myStates[t.id] ?? "not_started")).length;

  // Recommendations and today's workload
  const recs = recommendTopics(cur.topics, cur.prereqs, myStates, 3);
  const overdue = revisions.filter((r) => new Date(r.due_at).getTime() < now - 86_400_000).length;
  const dueToday = revisions.filter((r) => new Date(r.due_at).getTime() <= now).length - overdue;
  const workload = suggestWorkload({ dailyGoalMinutes: me.preferences.dailyGoalMinutes, overdueRevisions: overdue, dueTodayRevisions: Math.max(0, dueToday) });

  // Daily goals (progress is derived from real activity; rewards come from the activities themselves)
  const today = localDay(new Date(now), tz);
  const attempts = (attemptsRes.data ?? []) as Pick<Attempt, "problem_id" | "result" | "attempted_at" | "is_revision" | "independent">[];
  const todays = attempts.filter((a) => localDay(a.attempted_at, tz) === today);
  const solvedToday = new Set(todays.filter((a) => a.result === "solved" || a.result === "solved_with_hints").map((a) => a.problem_id)).size;
  const revisedToday = todays.filter((a) => a.is_revision).length;
  const sessions = (sessionsRes.data ?? []) as Pick<StudySession, "duration_minutes" | "ended_at">[];
  const focusToday = sessions.filter((s) => s.ended_at && localDay(s.ended_at, tz) === today).reduce((s, x) => s + (x.duration_minutes ?? 0), 0);
  const focusWeek = sessions.filter((s) => s.ended_at && new Date(s.ended_at).getTime() >= weekStart).reduce((s, x) => s + (x.duration_minutes ?? 0), 0);
  const readToday = progress.filter((p) => p.user_id === me.id && p.notes_read_at && localDay(p.notes_read_at, tz) === today).length;
  const quests = [
    { label: `Solve ${plural(workload.problems, "problem")}`, value: solvedToday, target: workload.problems, href: "/problems" },
    { label: revisions.length ? `Clear ${plural(Math.max(1, workload.reviewCount), "revision")}` : "Read one topic's notes",
      value: revisions.length ? revisedToday : readToday, target: revisions.length ? Math.max(1, workload.reviewCount) : 1, href: revisions.length ? "/revision" : "/roadmap/topics" },
    { label: "25 minutes of focus", value: focusToday, target: 25, href: "/study-room" },
  ];

  const partnerSession = partnerSessionRes.data as StudySession | null;
  const myActive = (myActiveRes.data ?? null) as StudySession | null;
  const due = revisions.filter((r) => new Date(r.due_at).getTime() <= now);
  const dueByTopic = new Map<string, number>();
  for (const r of due) {
    const id = r.topic_id ?? (r.problem_id ? cur.topicOfProblem[r.problem_id] : null);
    if (id) dueByTopic.set(id, (dueByTopic.get(id) ?? 0) + 1);
  }
  const next = recs[0];
  const nextTrack = next ? cur.tracks.find((t) => t.id === next.track_id) : undefined;
  const nextProgress = next ? progress.find((p) => p.user_id === me.id && p.topic_id === next.id) : undefined;

  // The battle in one honest sentence, from the same numbers the battle card shows.
  const [mine, theirs] = competition.players;
  const gap = theirs ? mine.week.points - theirs.week.points : 0;
  const mediumPts = competition.rules.find((r) => r.event_type === "solve_medium")?.points ?? 0;
  const motivation = !theirs
    ? "Invite your partner to start the battle. Until then, every solve still counts towards your level."
    : mine.week.points === 0 && theirs.week.points === 0 ? "Fresh week, empty scoreboard. The first problem solved takes the lead."
    : gap > 0 ? `You're ${gap} points ahead of ${theirs.name} this week. Keep the pressure on.`
    : gap < 0 ? `${theirs.name} is ${-gap} points ahead this week${mediumPts ? `, about ${Math.max(1, Math.ceil(-gap / mediumPts))} medium ${-gap > mediumPts ? "problems" : "problem"} to catch up` : ""}.`
    : `You and ${theirs.name} are tied this week. Next solve breaks it.`;

  const data: DashboardData = {
    me: { id: me.id, name: me.display_name },
    greeting: greeting(tz),
    motivation,
    streak: { current: myRow?.current_streak ?? 0, best: myRow?.longest_streak ?? 0 },
    competition,
    defaultPeriod: dashboardPrefs(me.preferences).period,
    hidden: dashboardPrefs(me.preferences).hidden,
    studying: myActive ? { goal: myActive.goal ?? null } : null,
    stats: [
      { label: "Problems solved", value: String(myRow?.solved ?? 0), hint: `+${mine.week.solved.total} this week`, href: "/problems", icon: Code2 },
      { label: "Accuracy", value: mine.all.accuracy.pct === null ? "—" : `${mine.all.accuracy.pct}%`, hint: mine.all.accuracy.total ? `${mine.all.accuracy.correct}/${mine.all.accuracy.total} test answers` : "take a topic test", href: "/assess", icon: Target },
      { label: "Weekly XP", value: (myRow?.weekly_xp ?? 0).toLocaleString("en"), hint: `${mine.week.points} competition pts`, href: "/leaderboard", icon: Sparkles },
      { label: "Lifetime XP", value: (myRow?.lifetime_xp ?? 0).toLocaleString("en"), hint: `level ${lvl.level}`, href: "/analytics", icon: BarChart3 },
      { label: "Study time", value: focusWeek >= 60 ? `${Math.floor(focusWeek / 60)}h ${focusWeek % 60}m` : `${focusWeek}m`, hint: "focus sessions this week", href: "/history", icon: Timer },
      { label: "Streak", value: `${myRow?.current_streak ?? 0}d`, hint: `best ${myRow?.longest_streak ?? 0} days`, href: "/history", icon: Flame },
      { label: "Roadmap", value: `${mine.roadmapPct}%`, hint: `${myDone} of ${cur.topics.length} topics`, href: "/roadmap/topics", icon: MapIcon },
      { label: "Assessments", value: String(assessRes.count ?? 0), hint: "tests completed", href: "/assess", icon: Award },
    ],
    quests,
    plan: `Today's plan: ${workload.reviewCount ? `${plural(workload.reviewCount, "review")}, ` : ""}${plural(workload.problems, "problem")} and about ${workload.readingMinutes} minutes of reading.`,
    next: next ? {
      id: next.id, title: next.title, reason: next.reason, state: myStates[next.id] ?? "not_started", mastery: nextProgress?.mastery_score ?? 0,
      lastVisited: nextProgress ? relativeTime(nextProgress.last_activity_at, now) : null, estimatedHours: next.estimated_hours,
      track: nextTrack && { code: nextTrack.code, title: nextTrack.title, color: nextTrack.color },
    } : null,
    moreRecs: recs.slice(1).map((t) => ({ id: t.id, title: t.title, reason: t.reason })),
    quick: [
      { href: "/problems", icon: Library, label: "Practice problems" },
      { href: "/assess", icon: ClipboardCheck, label: "Take an assessment" },
      { href: "/study-room", icon: Timer, label: myActive ? "Back to focus" : "Start focus session" },
      { href: "/mock-interview", icon: Mic, label: "Mock interview" },
      { href: "/revision", icon: CalendarClock, label: "Revision" },
      { href: "/study-room", icon: Coffee, label: "Study room" },
      { href: "/readiness", icon: Gauge, label: "Readiness" },
      { href: next ? `/topics/${next.id}/read` : "/roadmap/topics", icon: BookOpen, label: "Read notes" },
    ].filter((q, i, all) => all.findIndex((x) => x.label === q.label) === i),
    revision: {
      dueNow: due.length, overdue,
      topics: [...dueByTopic.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id, count]) => ({ id, title: cur.topicById.get(id)?.title ?? id, count })),
    },
    partner: partner ? {
      name: partner.display_name, avatarId: partner.avatar_id, accessory: partner.cosmetics?.accessory ?? null, level: partnerRow?.level ?? 1,
      studying: partnerSession ? { goal: partnerSession.goal ?? null } : null,
      recent: ((partnerXpRes.data ?? []) as { id: string; event_type: string; created_at: string }[]).map((e) => ({
        key: e.id, text: ACTIVITY[e.event_type] ?? e.event_type.replace(/_/g, " "), when: relativeTime(e.created_at, now),
      })),
    } : null,
    challenges: challenges.filter((c) => c.scope === "shared").slice(0, 2).map((c) => ({
      id: c.id, title: c.title, progress: c.groupProgress, target: c.target, xpReward: c.xpReward,
    })),
    achievements: ((recentAwards.data ?? []) as { user_id: string; achievement_id: string; awarded_at: string }[]).slice(0, 4).map((a) => {
      const def = achievements.get(a.achievement_id);
      const who = ctx.members.find((m) => m.id === a.user_id);
      return { key: a.user_id + a.achievement_id, title: def?.title ?? a.achievement_id, icon: def?.icon ?? "star", who: who?.id === me.id ? "You" : who?.display_name ?? "Partner", when: relativeTime(a.awarded_at, now) };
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
      {partner && <PrankInbox key={partner.id} />}
    </>
  );
}
