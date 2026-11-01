import { nowMs } from "@/lib/clock";
import Link from "next/link";
import { ArrowRight, CalendarClock, Crown, Flame, Flag, Sparkles, Swords, Target, Users } from "lucide-react";
import { getGroupContext, db } from "@/lib/data/session";
import { getCurriculum } from "@/lib/data/curriculum";
import { getChallenges, getCompareGrid, getLeaderboard, getProgress, getRevisionQueue, isoWeekStart, statesFor } from "@/lib/data/progress";
import { recommendTopics, suggestWorkload } from "@/lib/recommendations";
import { metricLeader, topicLeader } from "@/lib/leaders";
import { levelProgress, xpForLevel } from "@/lib/xp";
import { greeting, localDay, pct, plural, relativeTime } from "@/lib/format";
import { CharacterSvg } from "@/components/characters/character-svg";
import { AchievementIcon } from "@/components/icons";
import { Badge, ButtonLink, Card, CardTitle, EmptyState, ProgressBar, ProgressRing, StateBadge } from "@/components/ui/primitives";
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

  const [cur, board, progress, revisions, challenges, grid, achievementsRes, recentAwards, attemptsRes, sessionsRes, partnerSessionRes] = await Promise.all([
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
  const partnerStates = partner ? statesFor(progress, partner.id) : {};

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

  // Milestones
  const solved = myRow?.solved ?? 0;
  const nextSolve = [10, 50, 100, 200, 300].find((n) => n > solved);
  const milestones = [
    { label: `Reach level ${lvl.level + 1}`, value: myRow?.lifetime_xp ?? 0, target: xpForLevel(lvl.level + 1), icon: Sparkles },
    ...(nextSolve ? [{ label: `Solve ${nextSolve} problems`, value: solved, target: nextSolve, icon: Target }] : []),
    { label: `Complete ${myDone < 10 ? 10 : Math.ceil((myDone + 1) / 10) * 10} topics`, value: myDone, target: myDone < 10 ? 10 : Math.ceil((myDone + 1) / 10) * 10, icon: Flag },
  ];

  const partnerSession = partnerSessionRes.data as StudySession | null;
  const shared = challenges.find((c) => c.scope === "shared");
  const continueTopic = recs[0];

  return (
    <div className="space-y-6">
      {sp.joined === "1" && (
        <p role="status" className="rounded-2xl border border-mint-300 bg-mint-100 px-4 py-3 font-semibold text-mint-700">
          You joined the group — welcome to your shared universe! 🎉
        </p>
      )}

      {/* Hero */}
      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Card className="relative overflow-hidden bg-gradient-to-br from-pink-50 via-surface to-lav-50 dark:from-pink-700/10 dark:via-surface dark:to-lav-700/10">
          <div className="flex flex-wrap items-center gap-5">
            <CharacterSvg id={me.avatar_id} size={112} mood={(myRow?.current_streak ?? 0) > 0 ? "happy" : "idle"}
              accessory={me.cosmetics?.accessory} tint={me.cosmetics?.tint} animated={!me.preferences.reducedMotion} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-pink-500">{greeting(tz)}, {me.display_name}</p>
              <h1 className="font-display text-3xl font-semibold leading-tight">
                {continueTopic ? <>Today: <span className="text-lav-500">{continueTopic.title}</span></> : "You've cleared the roadmap!"}
              </h1>
              <p className="mt-1 text-sm text-muted">
                Suggested plan: {workload.reviewCount ? `${plural(workload.reviewCount, "revision")}, ` : ""}{plural(workload.problems, "problem")} and ~{workload.readingMinutes} min of reading ({workload.minutes} min goal).
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <ButtonLink href={continueTopic ? `/topics/${continueTopic.id}` : "/roadmap"} size="lg">
                  Continue learning <ArrowRight className="size-4" />
                </ButtonLink>
                {revisions.length > 0 && <ButtonLink href="/revision" variant="secondary" size="lg"><CalendarClock className="size-4" /> {revisions.filter((r) => new Date(r.due_at).getTime() <= now).length} due</ButtonLink>}
              </div>
            </div>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-muted">Level {lvl.level}</p>
              <ProgressBar value={lvl.current} max={lvl.needed} className="mt-2" label="Level progress" />
              <p className="mt-1 text-xs text-muted">{(myRow?.lifetime_xp ?? 0).toLocaleString()} XP · {lvl.needed - lvl.current} to go</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-muted">Streak</p>
              <p className="mt-1 flex items-center gap-1 font-display text-2xl font-semibold"><Flame className="size-5 text-coral-500" /> {myRow?.current_streak ?? 0}</p>
              <p className="text-xs text-muted">best {myRow?.longest_streak ?? 0} · 1 rest day/week allowed</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-muted">Roadmap</p>
              <p className="mt-1 font-display text-2xl font-semibold">{pct(myDone, totalTopics)}%</p>
              <p className="text-xs text-muted">{myDone}/{totalTopics} topics complete</p>
            </div>
          </div>
        </Card>

        <Card>
          <CardTitle icon={<Users className="size-5" />}>Your partner</CardTitle>
          {partner ? (
            <div>
              <div className="flex items-center gap-4">
                <CharacterSvg id={partner.avatar_id} size={84} mood={partnerSession ? "focus" : "idle"} accessory={partner.cosmetics?.accessory} tint={partner.cosmetics?.tint} />
                <div className="min-w-0">
                  <p className="font-display text-xl font-semibold">{partner.display_name}</p>
                  <p className="text-sm text-muted">Level {partnerRow?.level ?? 1} · {(partnerRow?.lifetime_xp ?? 0).toLocaleString()} XP</p>
                  {partnerSession ? (
                    <Badge tone="mint" className="mt-1.5">● Studying now{partnerSession.goal ? ` — ${partnerSession.goal}` : ""}</Badge>
                  ) : (
                    <Badge className="mt-1.5">{partnerRow?.current_streak ? `${partnerRow.current_streak}-day streak` : "Not studying right now"}</Badge>
                  )}
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl bg-surface-2 p-2.5"><p className="text-xs text-muted">This week</p><p className="font-bold">{partnerRow?.weekly_xp ?? 0} XP</p></div>
                <div className="rounded-xl bg-surface-2 p-2.5"><p className="text-xs text-muted">Topics done</p><p className="font-bold">{cur.topics.filter((t) => doneStates.includes(partnerStates[t.id] ?? "not_started")).length}/{totalTopics}</p></div>
              </div>
              <ButtonLink href="/study-room" variant="soft" className="mt-4 w-full">Open the study room</ButtonLink>
            </div>
          ) : (
            <EmptyState title="Studying solo for now" action={<ButtonLink href="/settings#group" size="sm">Invite your partner</ButtonLink>}>
              Create an invite link in Settings and send it to your study partner.
            </EmptyState>
          )}
        </Card>
      </div>

      {/* Quests, goals, leaders */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardTitle icon={<Target className="size-5" />}>Daily quests</CardTitle>
          <ul className="space-y-3">
            {quests.map((q) => (
              <li key={q.label}>
                <Link href={q.href} className="group block">
                  <div className="flex items-center justify-between text-sm">
                    <span className={q.value >= q.target ? "font-bold text-mint-700 line-through decoration-2" : "font-bold text-ink group-hover:text-pink-500"}>{q.label}</span>
                    <span className="text-muted">{Math.min(q.value, q.target)}/{q.target}</span>
                  </div>
                  <ProgressBar value={q.value} max={q.target} tone={q.value >= q.target ? "mint" : "pink"} size="sm" className="mt-1.5" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">Quests reset at midnight ({tz}). XP comes from the activities themselves.</p>
        </Card>

        <Card>
          <CardTitle icon={<Flag className="size-5" />}>Weekly goals</CardTitle>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm"><span className="font-bold">Problems solved</span><span className="text-muted">{weekSolved}/{weeklyProblemGoal}</span></div>
              <ProgressBar value={weekSolved} max={weeklyProblemGoal} tone="lav" className="mt-1.5" />
            </div>
            <div>
              <div className="flex justify-between text-sm"><span className="font-bold">Focus minutes</span><span className="text-muted">{weekFocus}/{weeklyFocusGoal}</span></div>
              <ProgressBar value={weekFocus} max={weeklyFocusGoal} tone="sky" className="mt-1.5" />
            </div>
          </div>
          <p className="mt-3 text-xs text-muted">Change your goals in <Link href="/settings" className="underline">Settings</Link>.</p>
        </Card>

        <Card>
          <CardTitle icon={<Crown className="size-5" />} action={<Link href="/leaderboard" className="text-sm font-bold text-lav-500">Details</Link>}>Who&apos;s leading</CardTitle>
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between"><dt className="text-muted">This week (XP)</dt><dd className="font-bold">{nameOf(weeklyLeader) ?? "Tied"} {weeklyLeader && <Crown className="ml-1 inline size-4 text-butter-500" />}</dd></div>
            <div className="flex items-center justify-between"><dt className="text-muted">Lifetime (XP)</dt><dd className="font-bold">{nameOf(lifetimeLeader) ?? "Tied"}</dd></div>
            <div className="flex items-center justify-between"><dt className="text-muted">Topic leads (mastery)</dt><dd className="font-bold">You {myLeads} · {partner ? `${partner.display_name} ${partnerLeads}` : "—"}</dd></div>
          </dl>
          <ButtonLink href="/compare" variant="secondary" size="sm" className="mt-4">Compare topic by topic</ButtonLink>
        </Card>
      </div>

      {/* Curriculum + revision */}
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardTitle action={<Link href="/roadmap" className="text-sm font-bold text-lav-500">Roadmap</Link>}>Curriculum &amp; mastery</CardTitle>
          <div className="flex flex-col gap-5 sm:flex-row">
            <ProgressRing value={pct(myDone, totalTopics)} size={112} stroke={10} label="Overall completion">
              <span className="font-display text-2xl font-semibold">{pct(myDone, totalTopics)}%</span>
            </ProgressRing>
            <ul className="flex-1 space-y-2.5">
              {cur.tracks.map((t) => {
                const topics = cur.topicsByTrack(t.id);
                const done = topics.filter((x) => doneStates.includes(myStates[x.id] ?? "not_started")).length;
                const mastered = topics.filter((x) => myStates[x.id] === "mastered").length;
                return (
                  <li key={t.id}>
                    <Link href={`/tracks/${t.id}`} className="group block">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2 font-bold group-hover:text-pink-500">
                          <span className="grid size-5 place-items-center rounded-md text-[0.65rem] font-extrabold text-[#2d2433]" style={{ background: t.color }}>{t.code}</span>
                          {t.title}
                        </span>
                        <span className="text-xs text-muted">{done}/{topics.length}{mastered ? ` · ★${mastered}` : ""}</span>
                      </div>
                      <ProgressBar value={done} max={topics.length} size="sm" className="mt-1" tone="lav" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </Card>

        <Card>
          <CardTitle icon={<CalendarClock className="size-5" />} action={<Link href="/revision" className="text-sm font-bold text-lav-500">All</Link>}>Upcoming revision</CardTitle>
          {revisions.length === 0 ? (
            <EmptyState title="Nothing to revise yet">Missed or hinted problems — and completed topics — will be scheduled here automatically.</EmptyState>
          ) : (
            <ul className="space-y-2">
              {revisions.slice(0, 5).map((r) => {
                const due = new Date(r.due_at).getTime();
                const title = r.problem_id ? cur.problemById.get(r.problem_id)?.title : cur.topicById.get(r.topic_id ?? "")?.title;
                const href = r.problem_id ? `/problems/${r.problem_id}?revision=${r.id}` : `/topics/${r.topic_id}/test`;
                return (
                  <li key={r.id}>
                    <Link href={href} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2 hover:border-lav-300">
                      <span className="min-w-0 truncate text-sm font-bold">{title ?? "Review"}</span>
                      <Badge tone={due < now - 86_400_000 ? "coral" : due <= now ? "butter" : "neutral"}>
                        {due <= now ? (due < now - 86_400_000 ? "Overdue" : "Due") : relativeTime(r.due_at)}
                      </Badge>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {/* Challenge, achievements, milestones */}
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Card>
          <CardTitle icon={<Swords className="size-5" />} action={<Link href="/challenges" className="text-sm font-bold text-lav-500">All</Link>}>Shared challenge</CardTitle>
          {shared ? (
            <div>
              <p className="font-bold">{shared.title}</p>
              <p className="text-sm text-muted">{shared.description}</p>
              <ProgressBar value={shared.groupProgress} max={shared.target} tone="mint" className="mt-3" />
              <div className="mt-2 flex items-center justify-between text-xs text-muted">
                <span>{Math.min(shared.groupProgress, shared.target)}/{shared.target} together</span>
                <span>+{shared.xpReward} XP each</span>
              </div>
              <div className="mt-3 flex gap-2">
                {shared.members.map((m) => {
                  const p = ctx.members.find((x) => x.id === m.userId);
                  return (
                    <div key={m.userId} className="flex items-center gap-1.5 rounded-full bg-surface-2 py-1 pl-1 pr-3 text-xs font-bold">
                      <CharacterSvg id={p?.avatar_id} size={22} /> {m.progress}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <EmptyState title="Challenges appear once you're in a group" />
          )}
        </Card>

        <Card>
          <CardTitle icon={<Sparkles className="size-5" />} action={<Link href="/achievements" className="text-sm font-bold text-lav-500">All</Link>}>Recent achievements</CardTitle>
          {(recentAwards.data ?? []).length === 0 ? (
            <EmptyState title="Your first badge is close">Solve a problem to earn “First steps”.</EmptyState>
          ) : (
            <ul className="space-y-2.5">
              {(recentAwards.data ?? []).map((a: { user_id: string; achievement_id: string; awarded_at: string }) => {
                const def = achievements.get(a.achievement_id);
                const who = ctx.members.find((m) => m.id === a.user_id);
                return (
                  <li key={a.user_id + a.achievement_id} className="flex items-center gap-3">
                    <span className="grid size-9 place-items-center rounded-xl bg-butter-100 text-butter-700"><AchievementIcon name={def?.icon ?? "star"} className="size-4.5" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">{def?.title}</p>
                      <p className="text-xs text-muted">{who?.id === me.id ? "You" : who?.display_name} · {relativeTime(a.awarded_at)}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card>
          <CardTitle icon={<Flag className="size-5" />}>Upcoming milestones</CardTitle>
          <ul className="space-y-3">
            {milestones.map(({ label, value, target, icon: Icon }) => (
              <li key={label}>
                <div className="flex items-center justify-between text-sm"><span className="flex items-center gap-2 font-bold"><Icon className="size-4 text-lav-500" />{label}</span><span className="text-xs text-muted">{value}/{target}</span></div>
                <ProgressBar value={value} max={target} size="sm" tone="butter" className="mt-1.5" />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {recs.length > 1 && (
        <Card>
          <CardTitle>Recommended next</CardTitle>
          <div className="grid gap-3 md:grid-cols-3">
            {recs.map((t) => (
              <Link key={t.id} href={`/topics/${t.id}`} className="rounded-2xl border border-line p-4 transition hover:-translate-y-0.5 hover:border-lav-300">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-xs font-bold text-muted">{cur.trackById.get(t.track_id)?.title}</span>
                  <StateBadge state={myStates[t.id] ?? "not_started"} />
                </div>
                <p className="font-bold">{t.title}</p>
                <p className="mt-1 text-xs text-muted">{t.reason} · ~{t.estimated_hours}h</p>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
