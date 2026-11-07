"use client";

import { useEffect } from "react";
import { emitAvatarEvent } from "@/lib/avatars/events";
import { useToast } from "@/components/ui/toast";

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
