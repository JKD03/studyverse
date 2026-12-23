"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { EyeOff, Settings2 } from "lucide-react";
import { behaviorFor } from "@/lib/avatars/behaviors";
import { useAvatarEvents } from "@/lib/avatars/events";
import type { AvatarEvent } from "@/lib/avatars/types";
import { characterById } from "@/lib/characters";
import type { PetPrefs } from "@/lib/theme";
import { cn } from "@/components/ui/primitives";
import { usePresence } from "@/components/ui/use-presence";
import { Sparkburst } from "@/components/ui/sparkburst";
import { useToast } from "@/components/ui/toast";
import { updatePreferences } from "@/app/actions/activity";
import { PET_SCALE, PetSprite, fitBox } from "@/components/characters/pet-sprite";
import { MOVES, moveSeconds, pickMove, usePet, type PetMove } from "@/components/characters/pet-routine";
import { useSheet } from "@/components/characters/use-sheet";

const WALK_SPEED = 26; // sprite pixels per second, so a smaller pet covers less ground per step
const SPEECH_GAP_MS = 75_000; // unsolicited bubbles at most this often
const between = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

/** Hop somewhere or do something on the spot; it never stays put for more than two turns. */
function pickAuto(sinceWalk: number): "walk" | "act" {
  if (sinceWalk >= 2) return "walk";
  return Math.random() < 0.38 ? "walk" : "act";
}

/**
 * The companion: your pet, living along the bottom-right edge of every page. Everything it does is
 * one of its own sprite animations (idle, walk, happy, sleep, from the front or the side): it walks
 * up and down the edge facing the way it goes, looks around, has a happy wiggle and naps. Every 4–8
 * seconds it picks something; you never choose for it. XP makes it wiggle on the spot with a "+N XP";
 * milestones get a longer celebration. Bubbles are rare and stay quiet inside tests and problems.
 * Reduced motion or "idle animation" off keeps it still.
 */
export function FloatingPet({ avatarId, accessory, reducedMotion, prefs }: {
  avatarId: string | null; accessory: string | null; reducedMotion: boolean; prefs: PetPrefs;
}) {
  const path = usePathname();
  // Pages with their own full-size companion don't need a second one.
  const elsewhere = path.startsWith("/study-room") || path.startsWith("/characters");
  if (!prefs.visible || elsewhere) return null;
  return <Pet key={`${avatarId}-${prefs.idle}-${reducedMotion}`} avatarId={avatarId} accessory={accessory} reducedMotion={reducedMotion} prefs={prefs} path={path} />;
}

function Pet({ avatarId, accessory, reducedMotion, prefs, path }: {
  avatarId: string | null; accessory: string | null; reducedMotion: boolean; prefs: PetPrefs; path: string;
}) {
  const c = characterById(avatarId);
  const b = behaviorFor(c.id);
  const [osReduced, setOsReduced] = useState(false);
  const still = reducedMotion || osReduced || !prefs.idle;
  const [visible, setVisible] = useState(true);
  const waiting = useSheet(c.id, false, still);
  const [open, setOpen] = useState(false);
  const pet = usePet(c.id, { enabled: !still, auto: false });
  const { play, walk: setWalking, xp, celebrate, hold } = pet;
  const [current, setCurrent] = useState<{ label: string; message: string }>({ label: "Hanging out", message: "Tap me any time." });
  const [bubble, setBubble] = useState<{ text: string; key: number; open: boolean } | null>(null);
  const [burst, setBurst] = useState(0);
  const [xpFloat, setXpFloat] = useState<{ key: number; text: string } | null>(null);
  // Distance (px) moved left from the resting spot at the right edge, and how long the glide takes.
  const [walk, setWalk] = useState({ x: 0, seconds: 0 });
  const offset = useRef(0);
  const lastSpoke = useRef(0);
  const lastMove = useRef<string | null>(null);
  const sinceWalk = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const loop = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pausedUntil = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const bubblePresence = usePresence(!!bubble?.open, 160);
  const card = usePresence(open, 160);
  const quiet = /^\/(assess\/|problems\/|mock-interview\/|topics\/[^/]+\/test)/.test(path);
  const toast = useToast();
  const [, start] = useTransition();

  useEffect(() => () => { timers.current.forEach(clearTimeout); if (loop.current) clearTimeout(loop.current); }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the OS setting once mounted
    setOsReduced(prefersReducedMotion());
    const update = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  /** Speech: tap answers always (if bubbles are on); everything else waits its turn and stays quiet in tests. */
  const say = useCallback((text: string, solicited: boolean) => {
    if (!prefs.speech) return;
    const now = Date.now();
    if (!solicited && (quiet || now - lastSpoke.current < SPEECH_GAP_MS)) return;
    lastSpoke.current = now;
    setBubble({ text, key: now, open: true });
    timers.current.push(setTimeout(() => setBubble((x) => (x && x.key === now ? { ...x, open: false } : x)), 3600));
  }, [prefs.speech, quiet]);

  /** Stops a glide where it is. */
  const settle = useCallback(() => {
    const el = root.current;
    if (el) {
      const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
      offset.current = Math.max(0, -m.m41);
    }
    setWalk({ x: offset.current, seconds: 0 });
    setWalking(null);
  }, [setWalking]);

  const act = useCallback((m: PetMove, force = false) => {
    settle();
    play(m, force);
    lastMove.current = m.id;
    setCurrent({ label: m.label, message: m.anim === "sleep" ? "Time for a tiny break!" : "Just doing my thing." });
    return moveSeconds(c.id, m);
  }, [play, settle, c.id]);

  /** Walk to a new spot along the bottom edge, facing the way it goes. */
  const stroll = useCallback(() => {
    const vw = window.innerWidth;
    const range = vw < 768 ? Math.min(160, vw - 140) : Math.min(340, vw * 0.24);
    let to = between(0, Math.max(0, range));
    if (Math.abs(to - offset.current) < 50) to = offset.current > range / 2 ? between(0, range / 3) : between((range * 2) / 3, range);
    const box = fitBox(c.id, "box", 1.04);
    const unit = (root.current?.querySelector("[data-testid=pet-figure]")?.clientWidth || 96) / (box.side / PET_SCALE);
    const seconds = Math.max(1.4, Math.abs(to - offset.current) / (WALK_SPEED * unit));
    // The offset grows to the left, so a bigger offset means walking west.
    setWalking(to > offset.current ? "West" : "East");
    setCurrent({ label: "Out for a walk", message: "Just stretching my legs." });
    offset.current = to;
    setWalk({ x: to, seconds });
    timers.current.push(setTimeout(() => setWalking(null), seconds * 1000));
    return seconds;
  }, [setWalking, c.id]);

  // Left alone, it keeps living. Pauses while the tab is hidden or its card is open; never runs
  // with reduced motion or idle animation off.
  useEffect(() => {
    if (still || !visible || open) return;
    let alive = true;
    const next = () => {
      if (!alive) return;
      const wait = Math.max(0, pausedUntil.current - Date.now());
      if (wait > 0) { loop.current = setTimeout(next, wait + 300); return; }
      let seconds = 0;
      if (pickAuto(sinceWalk.current) === "walk") { sinceWalk.current = 0; seconds = stroll(); }
      else {
        sinceWalk.current++;
        const m = pickMove(lastMove.current);
        if (m) seconds = act(m);
        else { lastMove.current = null; setCurrent({ label: "Hanging out", message: "Tap me any time." }); }
      }
      loop.current = setTimeout(next, Math.max(between(4, 8), seconds + 1) * 1000);
    };
    // Page load: a quiet idle first.
    loop.current = setTimeout(next, between(2.5, 4.5) * 1000);
    return () => { alive = false; if (loop.current) clearTimeout(loop.current); };
  }, [still, visible, open, stroll, act]);

  // Greets once per visit when you open the dashboard.
  useEffect(() => {
    if (path !== "/dashboard") return;
    try { if (sessionStorage.getItem("sv:pet:greeted")) return; sessionStorage.setItem("sv:pet:greeted", "1"); } catch { /* storage unavailable */ }
    const t = setTimeout(() => {
      act(MOVES.greet);
      pausedUntil.current = Date.now() + 3000;
      say(b.lines.welcome[0] ?? "Welcome back!", false);
    }, 900);
    return () => clearTimeout(t);
  }, [path, act, say, b]);

  /** XP: stop wherever it is and wiggle on the spot, with a floating "+N XP". */
  const onXp = useCallback((amount?: number) => {
    settle();
    xp();
    lastMove.current = MOVES.xp.id;
    if (amount) setXpFloat({ key: Date.now(), text: `+${amount} XP` });
    setCurrent({ label: MOVES.xp.label, message: amount ? `+${amount} XP. Nice work!` : "Nice work!" });
    pausedUntil.current = Date.now() + 3500;
  }, [settle, xp]);

  /** Milestones only: its longest happy wiggle. */
  const onMilestone = useCallback(() => {
    settle();
    celebrate();
    lastMove.current = MOVES.celebrate.id;
    setBurst(Date.now());
    setCurrent({ label: MOVES.celebrate.label, message: "That's a milestone!" });
    pausedUntil.current = Date.now() + moveSeconds(c.id, MOVES.celebrate) * 1000 + 800;
  }, [settle, celebrate, c.id]);

  // Real events only: these come from server-confirmed rewards and session changes.
  const onEvent = useCallback((e: AvatarEvent) => {
    const pick = (lines: string[]) => lines[Math.floor(Math.random() * lines.length)];
    switch (e.type) {
      case "xp": case "problemSolved":
        onXp(e.amount);
        say(e.amount ? `Nice work! +${e.amount} XP` : pick(b.lines.xp), false);
        break;
      case "achievement": case "levelUp": case "streak": case "challenge":
        onMilestone();
        say(pick(e.type === "levelUp" ? b.lines.levelUp : b.lines.streak), false);
        break;
      case "studyStart":
        settle();
        hold(8000);
        pausedUntil.current = Date.now() + 8000;
        setCurrent({ label: "Studying with you", message: "Focus mode on." });
        say(pick(b.lines.study), false);
        break;
      case "studyEnd":
        act(MOVES.happy, true);
        setCurrent({ label: "Happy wiggle", message: "Session done!" });
        say(pick(b.lines.studyEnd), false);
        break;
    }
  }, [b, say, onXp, onMilestone, settle, hold, act]);
  useAvatarEvents(onEvent);

  // Outside press or Escape closes the card; presses inside never do.
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", down);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", down); document.removeEventListener("keydown", key); };
  }, [open]);

  const hide = () => start(async () => {
    const r = await updatePreferences({ pet: { visible: false } });
    if (!r.ok) toast({ kind: "error", title: "Couldn't hide the companion", body: r.error });
    else toast({ kind: "info", title: `${c.name} is resting`, body: "Bring them back in Settings → Companion." });
  });

  const v = pet.view;
  return (
    <div ref={root} data-testid="pet" data-walking={walk.seconds > 0 || undefined}
      style={{ transform: `translateX(${-walk.x}px)`, transitionDuration: `${walk.seconds}s` }}
      className="pointer-events-none fixed bottom-[calc(4.9rem+env(safe-area-inset-bottom))] right-2 z-(--z-pet) flex flex-col items-end transition-transform ease-linear md:bottom-2 md:right-4">
      {card.mounted && (
        <div role="dialog" aria-label={`${c.name}`} data-state={card.state} style={{ ["--origin" as string]: "100% 100%" }}
          className="glass-thick presence pointer-events-auto mb-1 w-64 rounded-[var(--radius-menu)] p-3.5" data-testid="pet-card">
          <p className="text-caption font-bold text-muted">{c.name}</p>
          <p className="mt-0.5 text-callout font-bold text-ink" data-testid="pet-action">{current.label}</p>
          <p className="text-footnote text-ink-soft">{current.message}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button type="button" onClick={hide} className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-footnote font-bold text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink pointer-coarse:py-2.5">
              <EyeOff className="size-3.5" aria-hidden />Hide
            </button>
            <Link href="/settings#companion" onClick={() => setOpen(false)} aria-label="Companion settings"
              className="grid size-8 place-items-center rounded-full text-ink-soft transition-colors hover:bg-ink/[0.06] hover:text-ink pointer-coarse:size-10">
              <Settings2 className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      )}
      {bubblePresence.mounted && bubble && !card.mounted && (
        <div role="status" data-state={bubblePresence.state} style={{ ["--origin" as string]: "100% 100%" }}
          className="glass-bubble presence relative mb-1 mr-2 max-w-52 rounded-2xl px-3 py-2 text-footnote font-semibold text-ink [&::after]:left-auto [&::after]:right-8">
          {bubble.text}
        </div>
      )}
      <button type="button" data-testid="pet-button" aria-expanded={open} aria-label={`${c.name}, your companion: ${current.label}. Tap to see what it's up to.`}
        onPointerEnter={() => { if (!still && !pet.busy()) { settle(); pet.greet(); } }}
        onClick={() => {
          // A tap gets noticed with a happy wiggle; what it does next is its own choice.
          if (!open) {
            if (!still) act(MOVES.happy, true);
            say(b.lines.click[Math.floor(Math.random() * b.lines.click.length)], true);
          }
          setOpen((o) => !o);
        }}
        className={cn("pointer-events-auto relative size-16 rounded-3xl transition-transform duration-(--dur-fast) ease-out active:scale-95 sm:size-20 lg:size-24",
          "focus-visible:outline-offset-0", open && "bg-white/40 shadow-[0_0_0_2px_var(--color-primary-300)] dark:bg-white/5")}>
        <svg viewBox={fitBox(c.id, "box", 1.04).viewBox} className="relative z-[1] size-full overflow-visible" aria-hidden data-testid="pet-figure"
          data-action={v.move?.id} data-activity={v.walking ? "walk" : v.anim === "sleep" ? "sleep" : undefined}>
          <PetSprite id={c.id} anim={v.anim} side={v.side} cycles={v.cycles} playKey={v.key} still={still || !visible} accessory={accessory} {...waiting} />
        </svg>
        {burst > 0 && <Sparkburst key={burst} count={14} radius={52} />}
        {xpFloat && (
          <span key={xpFloat.key} aria-hidden onAnimationEnd={() => setXpFloat(null)}
            className="pointer-events-none absolute left-1/2 top-0 z-[2] animate-[xpfloat_1.6s_ease-out_forwards] whitespace-nowrap rounded-full bg-butter-100 px-2 py-0.5 font-display text-callout font-semibold text-butter-700 shadow-soft">
            {xpFloat.text}
          </span>
        )}
      </button>
    </div>
  );
}
