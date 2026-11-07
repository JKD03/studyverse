"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Coffee, Pause, Play, Square, Users } from "lucide-react";
import { CharacterSvg } from "@/components/characters/character-svg";
import { AvatarStage } from "@/components/avatars/avatar-stage";
import { Badge, Button, Card, CardTitle, Field, ProgressBar, cn, inputClass } from "@/components/ui/primitives";
import { useRewardToast, useToast } from "@/components/ui/toast";
import { endSession, startSession } from "@/app/actions/activity";
import { createClient } from "@/lib/supabase/client";
import { relativeTime } from "@/lib/format";
import type { Mood } from "@/lib/characters";
import type { StudySession } from "@/lib/types";

interface Person { id: string; name: string; avatarId: string | null; accessory: string | null; decor?: string[] }
interface Presence { userId: string; status: "idle" | "focus" | "break"; goal?: string | null; endsAt?: string | null }

const PRESETS = [25, 50, 90];

/** Current time, ticking each second while active. 0 until mounted so server and client markup match. */
function useNow(active: boolean) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clock starts on the client only
    setNow(Date.now());
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

const fmt = (ms: number) => {
  if (!Number.isFinite(ms) || Math.abs(ms) > 1e12) return "--:--";
  const s = Math.max(0, Math.round(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
};

export function StudyRoom({ groupId, me, partner, mySession, partnerSession, recent, topics, challenge }: {
  groupId: string | null;
  me: Person & { shareStatus: boolean; reducedMotion: boolean; enable3d: boolean };
  partner: Person | null;
  mySession: StudySession | null;
  partnerSession: StudySession | null;
  recent: StudySession[];
  topics: { id: string; title: string }[];
  challenge: { title: string; progress: number; target: number; metric: string } | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const reward = useRewardToast();
  const [pending, start] = useTransition();
  const [minutes, setMinutes] = useState(25);
  const [goal, setGoal] = useState("");
  const [topicId, setTopicId] = useState("");
  const [summary, setSummary] = useState("");
  const [breakEndsAt, setBreakEndsAt] = useState<number | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const [partnerPresence, setPartnerPresence] = useState<Presence | null>(null);
  const [show3d, setShow3d] = useState(me.enable3d);
  const now = useNow(Boolean(mySession) || breakEndsAt !== null || Boolean(partnerPresence?.endsAt));

  const endsAt = mySession ? new Date(mySession.started_at).getTime() + mySession.planned_minutes * 60_000 : null;
  const remaining = endsAt ? endsAt - now : 0;
  const elapsedMin = mySession && now ? Math.floor((now - new Date(mySession.started_at).getTime()) / 60_000) : 0;
  const mounted = now > 0;
  const timeUp = mounted && mySession !== null && remaining <= 0;
  const onBreak = breakEndsAt !== null && breakEndsAt > now;

  // Realtime presence (optional enhancement; page state is authoritative).
  useEffect(() => {
    if (!groupId) return;
    const supabase = createClient();
    const channel = supabase.channel(`room:${groupId}`, { config: { presence: { key: me.id } } });
    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState<Presence>();
      const other = Object.entries(state).find(([key]) => key !== me.id)?.[1]?.[0];
      setPartnerPresence(other ?? null);
    }).subscribe(async (status) => {
      if (status !== "SUBSCRIBED" || !me.shareStatus) return;
      await channel.track({
        userId: me.id,
        status: mySession ? "focus" : onBreak ? "break" : "idle",
        goal: mySession?.goal ?? null,
        endsAt: endsAt ? new Date(endsAt).toISOString() : null,
      } satisfies Presence);
    });
    return () => { void supabase.removeChannel(channel); };
  }, [groupId, me.id, me.shareStatus, mySession, onBreak, endsAt]);

  // Gentle chime when time is up (respects reduced motion by not animating; sound is short).
  useEffect(() => {
    if (!timeUp) return;
    toast({ kind: "info", title: "Time's up!", body: "Wrap up, write a quick summary and take a break." });
  }, [timeUp, toast]);

  const myMood: Mood = celebrate ? "cheer" : mySession ? (timeUp ? "happy" : "focus") : onBreak ? "sleepy" : "idle";
  const partnerStatus = partnerPresence?.status ?? (partnerSession ? "focus" : null);
  const partnerMood: Mood = partnerStatus === "focus" ? "focus" : partnerStatus === "break" ? "sleepy" : "idle";
  const partnerEndsAt = partnerPresence?.endsAt ? new Date(partnerPresence.endsAt).getTime()
    : partnerSession ? new Date(partnerSession.started_at).getTime() + partnerSession.planned_minutes * 60_000 : null;

  const begin = () => start(async () => {
    const r = await startSession(minutes, goal, topicId || null);
    if (!r.ok) return toast({ kind: "error", title: r.error });
    setCelebrate(false);
    setBreakEndsAt(null);
    router.refresh();
  });

  const finish = (abandon: boolean) => start(async () => {
    if (!mySession) return;
    const r = await endSession(mySession.id, summary, abandon);
    if (!r.ok) return toast({ kind: "error", title: r.error });
    if (r.data.status === "completed") {
      setCelebrate(true);
      reward(r.data, `${r.data.minutes} focused minutes — nice!`);
      setBreakEndsAt(Date.now() + (r.data.minutes >= 45 ? 10 : 5) * 60_000);
    } else {
      toast({ kind: "info", title: "Session ended", body: r.data.minutes < 5 ? "Sessions under 5 minutes aren't recorded." : "Marked as abandoned — no XP." });
    }
    setSummary("");
    router.refresh();
  });

  const recentByUser = useMemo(() => recent.slice(0, 6), [recent]);

  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      {/* The room */}
      <Card className="relative overflow-hidden p-0">
        <div className="relative h-[340px] bg-gradient-to-b from-[#f9e9ef] to-[#f3e7dc] dark:from-[#2b2233] dark:to-[#241e29]">
          {show3d ? (
            <>
              {/* The companion walks to the desk while you focus and naps on the cushion during breaks. */}
              <AvatarStage avatarId={me.avatarId ?? "bunny"} variant="room" mode={mySession ? "study" : onBreak ? "rest" : "idle"} decor={me.decor ?? []}
                height={340} animated={me.enable3d} reducedMotion={me.reducedMotion} className="absolute inset-0" />
              <span className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-surface/90 px-3 py-0.5 text-xs font-bold shadow-soft">You · {mySession ? "focusing" : onBreak ? "on a break" : "here"}</span>
            </>
          ) : (
            <>
              <RoomBackdrop night={mounted && (new Date(now).getHours() >= 19 || new Date(now).getHours() < 6)} />
              <div className="absolute bottom-10 left-[12%] flex flex-col items-center">
                <CharacterSvg id={me.avatarId} size={140} mood={myMood} accessory={mySession ? "headphones" : me.accessory} animated={!me.reducedMotion && !mySession} />
                <span className="mt-1 rounded-full bg-surface/90 px-3 py-0.5 text-xs font-bold shadow-soft">You · {mySession ? "focusing" : onBreak ? "on a break" : "here"}</span>
              </div>
            </>
          )}
          {partner && (
            <div className={cn("pointer-events-none absolute flex flex-col items-center", show3d ? "bottom-3 right-3" : "bottom-10 right-[12%]")}>
              <CharacterSvg id={partner.avatarId} size={show3d ? 84 : 130} mood={partnerMood} accessory={partnerStatus === "focus" ? "headphones" : partner.accessory} animated={!me.reducedMotion && partnerStatus !== "focus"} />
              <span className="mt-1 rounded-full bg-surface/90 px-3 py-0.5 text-xs font-bold shadow-soft">
                {partner.name} · {partnerStatus === "focus" ? `focusing${partnerEndsAt ? ` (${fmt(partnerEndsAt - now)})` : ""}` : partnerStatus === "break" ? "on a break" : partnerPresence ? "online" : "away"}
              </span>
            </div>
          )}
          {celebrate && !me.reducedMotion && <Confetti />}
          <button type="button" onClick={() => setShow3d((v) => !v)} className="absolute left-3 top-3 z-10 rounded-full bg-surface/80 px-3 py-1 text-xs font-bold text-ink-soft shadow-soft hover:bg-surface">
            {show3d ? "2D view" : "3D view"}
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-line px-5 py-3 text-sm">
          <Users className="size-4 text-muted" />
          {partner ? (
            partnerSession?.goal || partnerPresence?.goal ? <span>{partner.name}&apos;s goal: <strong>{partnerPresence?.goal ?? partnerSession?.goal}</strong></span>
              : <span className="text-muted">{partner.name} hasn&apos;t set a goal right now.</span>
          ) : <span className="text-muted">Invite your partner from Settings to study together.</span>}
          {!me.shareStatus && <Badge className="ml-auto">Your status is hidden</Badge>}
        </div>
      </Card>

      {/* Timer */}
      <div className="space-y-5">
        <Card>
          <CardTitle>{mySession ? "Focus session" : onBreak ? "Break time" : "Start a focus session"}</CardTitle>
          {mySession ? (
            <div>
              <p className={cn("text-center font-display text-6xl font-semibold tabular-nums", timeUp && "text-mint-500")} aria-live="off">{!mounted ? "--:--" : timeUp ? "Done!" : fmt(remaining)}</p>
              <ProgressBar value={mySession.planned_minutes * 60_000 - Math.max(remaining, 0)} max={mySession.planned_minutes * 60_000} tone="secondary" className="mt-4" label="Session progress" />
              <p className="mt-2 text-center text-sm text-muted">{mySession.goal ?? "No goal set"} · {elapsedMin} min so far</p>
              <Field label="Session summary (optional)" htmlFor="summary">
                <textarea id="summary" rows={2} maxLength={1000} value={summary} onChange={(e) => setSummary(e.target.value)} className={cn(inputClass, "mt-1 text-sm")} placeholder="What did you get done?" />
              </Field>
              <div className="mt-3 flex gap-2">
                <Button className="flex-1" onClick={() => finish(false)} disabled={pending}><Square className="size-4" /> {timeUp ? "Complete session" : "End session"}</Button>
                <Button variant="ghost" onClick={() => finish(true)} disabled={pending}>Abandon</Button>
              </div>
              {elapsedMin < 20 && <p className="mt-2 text-xs text-muted">Sessions of 20+ minutes earn XP (up to 4 per day).</p>}
            </div>
          ) : onBreak ? (
            <div className="text-center">
              <Coffee className="mx-auto size-8 text-butter-500" />
              <p className="mt-2 font-display text-5xl font-semibold tabular-nums">{fmt((breakEndsAt ?? now) - now)}</p>
              <p className="mt-2 text-sm text-muted">Stand up, stretch, drink some water. Your brain consolidates while you rest.</p>
              <Button variant="secondary" className="mt-4" onClick={() => setBreakEndsAt(null)}><Pause className="size-4" /> Skip break</Button>
            </div>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); begin(); }} className="space-y-4">
              <div role="radiogroup" aria-label="Duration" className="flex gap-2">
                {PRESETS.map((m) => (
                  <button key={m} type="button" role="radio" aria-checked={minutes === m} onClick={() => setMinutes(m)}
                    className={cn("flex-1 rounded-xl border py-2.5 font-bold", minutes === m ? "border-secondary-300 bg-secondary-100 text-secondary-700 dark:bg-secondary-700/25 dark:text-secondary-100" : "border-line")}>{m} min</button>
                ))}
              </div>
              <Field label="Goal" htmlFor="goal"><input id="goal" maxLength={200} value={goal} onChange={(e) => setGoal(e.target.value)} className={inputClass} placeholder="e.g. Finish 2 sliding-window problems" /></Field>
              <Field label="Topic (optional)" htmlFor="topic">
                <select id="topic" value={topicId} onChange={(e) => setTopicId(e.target.value)} className={inputClass}>
                  <option value="">No specific topic</option>
                  {topics.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                </select>
              </Field>
              <Button type="submit" size="lg" className="w-full" pending={pending}><Play className="size-4" /> {pending ? "Starting…" : "Start focusing"}</Button>
            </form>
          )}
        </Card>

        {challenge && (
          <Card>
            <CardTitle>Shared weekly challenge</CardTitle>
            <p className="font-bold">{challenge.title}</p>
            <ProgressBar value={challenge.progress} max={challenge.target} tone="mint" className="mt-2" />
            <p className="mt-1 text-xs text-muted">{Math.min(challenge.progress, challenge.target)}/{challenge.target}</p>
          </Card>
        )}

        <Card>
          <CardTitle>Recent sessions</CardTitle>
          {recentByUser.length === 0 ? <p className="text-sm text-muted">No completed sessions yet.</p> : (
            <ul className="space-y-2 text-sm">
              {recentByUser.map((s) => (
                <li key={s.id} className="flex items-start gap-2">
                  <CharacterSvg id={s.user_id === me.id ? me.avatarId : partner?.avatarId} size={24} />
                  <div className="min-w-0 flex-1">
                    <p><strong>{s.duration_minutes} min</strong>{s.goal ? ` · ${s.goal}` : ""}</p>
                    {s.summary && <p className="text-xs text-muted">{s.summary}</p>}
                  </div>
                  <span className="text-xs text-muted">{s.ended_at ? relativeTime(s.ended_at) : ""}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function RoomBackdrop({ night }: { night: boolean }) {
  return (
    <svg viewBox="0 0 600 340" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" aria-hidden>
      <rect x="230" y="34" width="140" height="110" rx="14" fill={night ? "#3b3561" : "#cfe6fb"} stroke="#e8d6cf" strokeWidth="8" />
      <path d="M300 34 v110 M230 89 h140" stroke="#e8d6cf" strokeWidth="5" />
      {night ? <circle cx="340" cy="64" r="12" fill="#f6eac2" /> : <circle cx="262" cy="64" r="14" fill="#fff4c9" />}
      <rect x="0" y="262" width="600" height="78" fill="#e9d3c4" opacity="0.7" />
      <rect x="40" y="222" width="190" height="14" rx="6" fill="#c9a389" />
      <rect x="370" y="222" width="190" height="14" rx="6" fill="#c9a389" />
      <rect x="60" y="236" width="10" height="34" fill="#b38b72" /><rect x="200" y="236" width="10" height="34" fill="#b38b72" />
      <rect x="390" y="236" width="10" height="34" fill="#b38b72" /><rect x="530" y="236" width="10" height="34" fill="#b38b72" />
      <rect x="160" y="196" width="40" height="26" rx="4" fill="#f4a7c0" /><rect x="410" y="200" width="34" height="22" rx="4" fill="#b9a7f4" />
      <path d="M520 222 v-46" stroke="#8d7a6a" strokeWidth="4" /><path d="M504 170 h32 l-8 -18 h-16 z" fill="#f6d98f" />
      {night && <ellipse cx="520" cy="190" rx="60" ry="40" fill="#f6d98f" opacity="0.15" />}
      <path d="M560 160 q-14 -30 4 -50 q8 26 -4 50" fill="#a7e2c6" /><rect x="550" y="158" width="22" height="20" rx="4" fill="#e1b8a4" />
      <path d="M36 150 q12 -26 0 -46 q-14 22 0 46" fill="#a7e2c6" /><rect x="24" y="148" width="24" height="18" rx="4" fill="#e1b8a4" />
    </svg>
  );
}

function Confetti() {
  const pieces = Array.from({ length: 18 }, (_, i) => i);
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {pieces.map((i) => (
        <span key={i} className="absolute top-0 size-2 animate-[fall_1.8s_ease-in_forwards] rounded-sm"
          style={{ left: `${(i * 53) % 100}%`, background: ["#f4a7c0", "#b9a7f4", "#a7cdf4", "#f6d98f", "#a7e2c6"][i % 5], animationDelay: `${(i % 6) * 0.08}s` }} />
      ))}
      <style>{`@keyframes fall { to { transform: translateY(340px) rotate(540deg); opacity: 0; } }`}</style>
    </div>
  );
}
