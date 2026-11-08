"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PetAnim, PetSide } from "@/lib/pet-sprites";
import { cycleSeconds } from "./pet-sprite";

/**
 * Something a pet does: one of its own sheet rows (idle, happy, sleep, walk, from a side) for about
 * `seconds`, rounded to whole loops of the animation.
 */
export interface PetMove { id: string; label: string; anim: PetAnim; side: PetSide; seconds: number }

export const MOVES = {
  happy: { id: "happy", label: "Having a happy wiggle", anim: "happy", side: "South", seconds: 2 },
  lookLeft: { id: "lookLeft", label: "Looking around", anim: "idle", side: "West", seconds: 2.6 },
  lookRight: { id: "lookRight", label: "Looking around", anim: "idle", side: "East", seconds: 2.6 },
  nap: { id: "nap", label: "Taking a nap", anim: "sleep", side: "South", seconds: 9 },
  /** A tap or hover: one quick happy loop. */
  greet: { id: "greet", label: "Saying hi", anim: "happy", side: "South", seconds: 0.6 },
  /** XP: a happy wiggle on the spot. */
  xp: { id: "xp", label: "Celebrating your XP", anim: "happy", side: "South", seconds: 2 },
  /** Milestones only (achievements, level-ups, streaks, challenges). */
  celebrate: { id: "celebrate", label: "Celebrating a milestone", anim: "happy", side: "South", seconds: 3.2 },
} satisfies Record<string, PetMove>;

/** Left alone, what it reaches for (the rest of the time it just idles, facing you). */
const ROUTINE: [PetMove | null, number][] = [[MOVES.happy, 26], [MOVES.lookLeft, 18], [MOVES.lookRight, 18], [MOVES.nap, 14], [null, 24]];
const between = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

export function pickMove(last: string | null, rng: () => number = Math.random): PetMove | null {
  const pool = ROUTINE.filter(([m]) => !m || m.id !== last);
  let r = rng() * pool.reduce((s, [, w]) => s + w, 0);
  for (const [m, w] of pool) { r -= w; if (r <= 0) return m; }
  return null;
}

/** Whole loops of the animation that fill about `m.seconds`, and how long they take. */
export function movePlan(id: string, m: PetMove) {
  const loop = cycleSeconds(id, m.anim, m.side);
  const cycles = Math.max(1, Math.round(m.seconds / loop));
  return { cycles, seconds: cycles * loop };
}
export const moveSeconds = (id: string, m: PetMove) => movePlan(id, m).seconds;

/** What to draw right now. */
export interface PetView { anim: PetAnim; side: PetSide; cycles: number; key: number; move: PetMove | null; walking: PetSide | null; sleeping: boolean }

/**
 * A pet's own routine. It idles facing you; every 4–8 seconds it may have a happy wiggle, look
 * around (turning to its side), or nap — never the same thing twice running. `celebrate()` is for
 * real milestones, `xp()` for XP, `greet()` for a tap or hover. While a move is playing nothing else
 * interrupts it unless forced. `walk(side)` plays its walk from that side while the caller moves it.
 * `enabled: false` (reduced motion, hidden) holds it on its first idle frame.
 */
export function usePet(id: string, { enabled, auto = true }: { enabled: boolean; auto?: boolean }) {
  const [move, setMove] = useState<PetMove | null>(null);
  const [key, setKey] = useState(0);
  const [walking, setWalking] = useState<PetSide | null>(null);
  const [sleeping, setSleeping] = useState(false);
  const busyUntil = useRef(0);
  const last = useRef<string | null>(null);
  const end = useRef<ReturnType<typeof setTimeout> | null>(null);

  const play = useCallback((m: PetMove, force = false) => {
    const now = Date.now();
    if (!force && now < busyUntil.current) return false;
    const { seconds } = movePlan(id, m);
    last.current = m.id;
    busyUntil.current = now + seconds * 1000;
    if (end.current) clearTimeout(end.current);
    setWalking(null);
    setMove(m);
    setKey((k) => k + 1);
    end.current = setTimeout(() => setMove((cur) => (cur === m ? null : cur)), seconds * 1000);
    return true;
  }, [id]);

  const stop = useCallback(() => {
    if (end.current) clearTimeout(end.current);
    busyUntil.current = 0;
    setMove(null);
  }, []);
  const celebrate = useCallback(() => { setSleeping(false); return play(MOVES.celebrate, true); }, [play]);
  const xp = useCallback(() => { setSleeping(false); return play(MOVES.xp, true); }, [play]);
  const greet = useCallback((force = false) => play(MOVES.greet, force), [play]);
  const busy = useCallback(() => Date.now() < busyUntil.current, []);
  const hold = useCallback((ms: number) => { busyUntil.current = Math.max(busyUntil.current, Date.now() + ms); }, []);
  const walk = useCallback((side: PetSide | null) => { if (side) stop(); setWalking(side); if (side) setKey((k) => k + 1); }, [stop]);

  useEffect(() => () => { if (end.current) clearTimeout(end.current); }, []);

  useEffect(() => {
    if (!enabled || !auto) return;
    let t: ReturnType<typeof setTimeout>;
    const next = () => {
      if (Date.now() >= busyUntil.current) {
        const m = pickMove(last.current);
        if (m) play(m); else last.current = null;
      }
      t = setTimeout(next, between(4, 8) * 1000);
    };
    // Page load: a quiet idle first, then the routine begins.
    t = setTimeout(next, between(2.5, 5) * 1000);
    return () => clearTimeout(t);
  }, [enabled, auto, play]);

  const live = enabled ? move : null;
  const walkSide = enabled ? walking : null;
  const view: PetView = walkSide
    ? { anim: "walk", side: walkSide, cycles: 0, key, move: null, walking: walkSide, sleeping }
    : live
      ? { anim: live.anim, side: live.side, cycles: movePlan(id, live).cycles, key, move: live, walking: null, sleeping }
      : { anim: sleeping ? "sleep" : "idle", side: "South", cycles: 0, key, move: null, walking: null, sleeping };
  return { view, play, stop, celebrate, xp, greet, busy, hold, walk, setSleeping };
}
