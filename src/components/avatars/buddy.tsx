"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CharacterSvg } from "@/components/characters/character-svg";
import { behaviorFor } from "@/lib/avatars/behaviors";
import { emitAvatarEvent, stageCount, useAvatarEvents } from "@/lib/avatars/events";
import type { AvatarEvent } from "@/lib/avatars/types";
import type { Mood } from "@/lib/characters";
import { useToast } from "@/components/ui/toast";
import { usePresence } from "@/components/ui/use-presence";
import { Sparkburst } from "@/components/ui/sparkburst";

/**
 * A small companion that pops up in the corner when something real happens (XP, achievements,
 * challenges) on pages without a 3D stage. It tucks itself away after a few seconds.
 */
export function Buddy({ avatarId, accessory, reducedMotion }: { avatarId: string | null; accessory: string | null; reducedMotion: boolean }) {
  const [shown, setShown] = useState<{ line: string; mood: Mood; xp?: number; key: number; open: boolean; burst: boolean } | null>(null);
  const presence = usePresence(!!shown?.open, 220);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const b = behaviorFor(avatarId);

  const onEvent = useCallback((e: AvatarEvent) => {
    if (stageCount() > 0) return;
    const pick = (lines: string[]) => lines[Math.floor(Math.random() * lines.length)];
    let next: { line: string; mood: Mood; xp?: number; burst?: boolean } | null = null;
    if (e.type === "xp") next = { line: pick(b.lines.xp), mood: "happy", xp: e.amount };
    else if (e.type === "problemSolved") next = { line: pick(b.lines.xp), mood: "happy" };
    else if (e.type === "achievement" || e.type === "challenge") next = { line: pick(b.lines.streak), mood: "cheer", burst: true };
    else if (e.type === "levelUp") next = { line: pick(b.lines.levelUp), mood: "cheer", burst: true };
    if (!next) return;
    setShown((prev) => ({ ...next, xp: next.xp ?? prev?.xp, burst: !!next.burst || !!prev?.burst, key: Date.now(), open: true }));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setShown((s) => (s ? { ...s, open: false } : s)), 4200);
  }, [b]);
  useAvatarEvents(onEvent);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  if (!presence.mounted || !shown) return null;
  return (
    <div data-state={presence.state} style={{ ["--origin" as string]: "100% 100%" }} role="status"
      className="presence pointer-events-none fixed bottom-28 right-4 z-(--z-nav) flex items-end gap-2 lg:bottom-6 lg:right-6">
      <div className="glass-thick relative mb-10 max-w-[210px] rounded-2xl px-3 py-2 text-sm font-semibold text-ink">
        {shown.line}
        {shown.xp ? <span className="ml-1 font-display text-butter-700">+{shown.xp} XP</span> : null}
      </div>
      <span className="relative">
        <CharacterSvg id={avatarId} size={84} mood={shown.mood} accessory={accessory} animated={!reducedMotion} />
        {shown.burst && <Sparkburst key={shown.key} count={14} radius={56} />}
      </span>
    </div>
  );
}

/**
 * Celebrates level-ups and streak milestones once, based on server-computed numbers.
 * The first visit only records the baseline so nothing is celebrated retroactively.
 */
export function MilestoneWatcher({ userId, level, streak, unlocks = [] }: { userId: string; level: number; streak: number; unlocks?: string[] }) {
  const toast = useToast();
  const unlockText = unlocks.join(", ");
  useEffect(() => {
    const key = `sv:milestones:${userId}`;
    let saved: { level: number; streak: number } | null = null;
    try { saved = JSON.parse(localStorage.getItem(key) ?? "null"); } catch { saved = null; }
    const MILESTONES = [3, 7, 14, 30, 60, 100];
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (saved) {
      if (level > saved.level) {
        timers.push(setTimeout(() => {
          emitAvatarEvent({ type: "levelUp" });
          toast({ kind: "reward", title: `Level ${level}!`, body: unlockText ? `Unlocked: ${unlockText}` : undefined });
        }, 1200));
      }
      else if (MILESTONES.includes(streak) && streak > saved.streak) timers.push(setTimeout(() => emitAvatarEvent({ type: "streak" }), 1200));
    }
    try { localStorage.setItem(key, JSON.stringify({ level, streak })); } catch { /* storage unavailable */ }
    return () => timers.forEach(clearTimeout);
  }, [userId, level, streak, toast, unlockText]);
  return null;
}
