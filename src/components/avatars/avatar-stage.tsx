"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { Palette, Shirt, Sparkles } from "lucide-react";
import { behaviorFor } from "@/lib/avatars/behaviors";
import { registerStage, useAvatarEvents } from "@/lib/avatars/events";
import type { AvatarEvent, AvatarMode } from "@/lib/avatars/types";
import { characterById } from "@/lib/characters";
import { cn } from "@/components/ui/primitives";
import { Menu, MenuContent, MenuLinkItem, MenuTrigger } from "@/components/ui/menu";
import { usePresence } from "@/components/ui/use-presence";
import { Sparkburst } from "@/components/ui/sparkburst";
import { PetSprite } from "@/components/characters/pet-sprite";
import { useSheet } from "@/components/characters/use-sheet";
import { MOVES, usePet } from "@/components/characters/pet-routine";
import { Pedestal, RoomBack } from "./room-2d";

const INACTIVE_MS = 3 * 60_000;

/** Where it stands in the room (feet, in room units), and how big it's drawn there. */
type Spot = "home" | "desk" | "rest" | "center" | "snack";
const ROOM: Record<Spot, { x: number; y: number }> = {
  home: { x: 430, y: 312 }, desk: { x: 232, y: 292 }, rest: { x: 590, y: 308 }, center: { x: 410, y: 326 }, snack: { x: 505, y: 322 },
};
const ROOM_SCALE = 0.8;
const WANDER: Spot[] = ["home", "center", "snack", "home"];
const between = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

export interface AvatarStageProps {
  avatarId: string;
  variant?: "pedestal" | "room";
  mode?: AvatarMode;
  decor?: string[];
  /** Pixels, or any CSS length (e.g. "100%" to fill a parent sized by responsive classes). */
  height?: number | string;
  /** User preference: false shows calm, still poses (same as reduced motion). */
  animated?: boolean;
  reducedMotion?: boolean;
  accessory?: string | null;
  /** Listen to app-wide avatar events (XP, sessions, achievements). Off for gallery previews. */
  listen?: boolean;
  /** Greet with a line when first shown. */
  greet?: boolean;
  /** A compact menu button (with `links`), or none. */
  actions?: "menu" | false;
  /** Show "Change character" and "Customise room" in the menu (the signed-in study corner). */
  links?: boolean;
  overlay?: ReactNode;
  className?: string;
}

/**
 * A pet on a pedestal or in its study corner, animated only with its own sprite sheets. It runs its
 * own routine (a happy wiggle, a look around or a nap every 4–8s, the odd walk around the room,
 * facing the way it goes), sits at the desk during focus sessions, naps on the cushion on breaks or
 * after a long quiet spell, says hi when hovered or tapped, wiggles for XP, and celebrates only for
 * real milestones.
 */
export function AvatarStage({
  avatarId, variant = "pedestal", mode = "idle", decor = [], height = 300, animated = true, reducedMotion = false,
  accessory, listen = true, greet = false, actions = "menu", links = false, overlay, className,
}: AvatarStageProps) {
  const c = characterById(avatarId);
  const lines = behaviorFor(c.id).lines;
  const room = variant === "room";
  const [bubble, setBubble] = useState<{ text: string; key: number; open: boolean } | null>(null);
  const bubblePresence = usePresence(!!bubble?.open, 160);
  const [burst, setBurst] = useState(0);
  const [floats, setFloats] = useState<{ key: number; text: string }[]>([]);
  const [visible, setVisible] = useState(true);
  const [osReduced, setOsReduced] = useState(false);
  const [inactive, setInactive] = useState(false);
  const [spot, setSpot] = useState<{ at: Spot; from: Spot; seconds: number }>({ at: "home", from: "home", seconds: 0 });
  // Narrow (phone-shaped) rooms zoom in on the furniture instead of showing a tiny room.
  const [narrow, setNarrow] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduced = reducedMotion || osReduced || !animated;
  const effective: AvatarMode = mode === "idle" && inactive ? "rest" : mode;
  const waiting = useSheet(c.id, false, reduced);
  const pet = usePet(c.id, { enabled: !reduced && visible, auto: effective === "idle" });
  const { play, celebrate, xp, busy, walk, setSleeping } = pet;

  const say = useCallback((text: string) => {
    setBubble({ text, key: Date.now(), open: true });
    if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
    bubbleTimer.current = setTimeout(() => setBubble((b) => (b ? { ...b, open: false } : b)), 3400);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the OS setting once mounted
    setOsReduced(prefersReducedMotion());
  }, []);

  /** Walks to a spot in the room; the pedestal has nowhere to go. */
  const goTo = useCallback((at: Spot) => {
    if (!room) return;
    setSpot((s) => (s.at === at ? s : { at, from: s.at, seconds: Math.max(0.8, Math.hypot(ROOM[s.at].x - ROOM[at].x, ROOM[s.at].y - ROOM[at].y) / 70) }));
  }, [room]);

  // Focus session → the desk; break or a long quiet spell → nap on the cushion.
  useEffect(() => {
    const at: Spot = effective === "study" ? "desk" : effective === "rest" ? "rest" : "home";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the page's mode drives where it walks to
    goTo(at);
    setSleeping(effective === "rest");
  }, [effective, goTo, setSleeping]);

  // Now and then, it potters around the room on its own.
  useEffect(() => {
    if (!room || reduced || !visible || effective !== "idle") return;
    let t: ReturnType<typeof setTimeout>;
    let i = 0;
    const next = () => {
      if (!busy()) goTo(WANDER[++i % WANDER.length]);
      t = setTimeout(next, between(12, 20) * 1000);
    };
    t = setTimeout(next, between(9, 14) * 1000);
    return () => clearTimeout(t);
  }, [room, reduced, visible, effective, goTo, busy]);

  // Walk (from the side it's heading) while moving between spots.
  useEffect(() => {
    if (!spot.seconds) return;
    walk(ROOM[spot.at].x < ROOM[spot.from].x ? "West" : "East");
    const t = setTimeout(() => walk(null), spot.seconds * 1000);
    return () => clearTimeout(t);
  }, [spot, walk]);

  useEffect(() => {
    if (!greet) return;
    const t = setTimeout(() => { play(MOVES.greet); say(lines.welcome[0] ?? "Hi!"); }, 700);
    return () => clearTimeout(t);
  }, [greet, play, say, lines]);

  const onEvent = useCallback((e: AvatarEvent) => {
    if (!listen) return;
    // Celebrations and sparks only for real milestones the server confirmed.
    if (e.type === "achievement" || e.type === "levelUp" || e.type === "streak" || e.type === "challenge") {
      celebrate();
      setBurst(Date.now());
    }
    if ((e.type === "xp" || e.type === "problemSolved") && e.amount) {
      xp();
      const key = Date.now() + Math.random();
      setFloats((f) => [...f.slice(-2), { key, text: `+${e.amount} XP` }]);
      setTimeout(() => setFloats((f) => f.filter((x) => x.key !== key)), 1800);
    }
  }, [listen, celebrate, xp]);
  useAvatarEvents(onEvent);
  useEffect(() => (listen ? registerStage() : undefined), [listen]);

  // Pause animation when scrolled away or when the tab is hidden.
  useEffect(() => {
    const el = container.current;
    if (!el) return;
    let onScreen = true;
    const update = () => setVisible(onScreen && !document.hidden);
    const io = new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; update(); }, { threshold: 0.05 });
    io.observe(el);
    const ro = new ResizeObserver(([entry]) => setNarrow(entry.contentRect.width / Math.max(1, entry.contentRect.height) < 1.6));
    ro.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => { io.disconnect(); ro.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, []);

  // Naps after a long period without input; never claims to know whether you're studying.
  useEffect(() => {
    if (!listen) return;
    let timer = setTimeout(() => setInactive(true), INACTIVE_MS);
    const activity = () => {
      clearTimeout(timer);
      setInactive(false);
      timer = setTimeout(() => setInactive(true), INACTIVE_MS);
    };
    const events = ["pointerdown", "keydown", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, activity, { passive: true }));
    return () => { clearTimeout(timer); events.forEach((e) => window.removeEventListener(e, activity)); };
  }, [listen]);

  useEffect(() => () => { if (bubbleTimer.current) clearTimeout(bubbleTimer.current); }, []);

  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  const s = room ? ROOM_SCALE : 1.15;
  const feet = room ? ROOM[spot.at] : { x: 150, y: 264 };

  return (
    <div ref={container} className={cn("relative select-none", className)} style={{ height }}>
      <button type="button" aria-label={`${c.name}. Tap to say hi.`}
        onClick={() => {
          if (!reduced) play(MOVES.greet, true);
          say(lines.click[Math.floor(Math.random() * lines.click.length)]);
        }}
        onPointerEnter={() => { if (!reduced && !pet.busy()) pet.greet(); }}
        className="absolute inset-0 block w-full cursor-pointer overflow-hidden"
        style={{ borderRadius: "inherit" }}>
        <svg viewBox={room ? (narrow ? "110 24 580 340" : "0 0 800 360") : "0 0 300 300"} preserveAspectRatio={room ? "xMidYMid meet" : "xMidYMax meet"}
          className="absolute inset-0 size-full" aria-hidden data-testid="stage-figure" data-action={pet.view.move?.id}>
          {room ? <RoomBack decor={decor} snack={c.id === "hamster" || c.id === "duckling" ? "seeds" : c.id === "bunny" || c.id === "turtle" ? "carrot" : "cookie"} /> : <Pedestal />}
          <g style={{ transform: `translate(${feet.x - 100 * s}px, ${feet.y - 190 * s}px) scale(${s})`, transition: `transform ${spot.seconds}s ease-in-out` }}>
            <PetSprite id={c.id} anim={pet.view.anim} side={pet.view.side} cycles={pet.view.cycles} playKey={pet.view.key} still={reduced || !visible} accessory={accessory} {...waiting} />
          </g>
        </svg>
      </button>

      {bubblePresence.mounted && bubble && (
        <div key={`bubble-${bubble.key}`} role="status" data-state={bubblePresence.state} style={{ ["--origin" as string]: "50% 100%" }}
          className="glass-bubble presence pointer-events-none absolute left-1/2 top-3 z-(--z-raised) max-w-[80%] -translate-x-1/2 rounded-2xl px-3.5 py-2 text-center text-sm font-semibold text-ink">
          {bubble.text}
        </div>
      )}
      {burst > 0 && <span key={`burst-${burst}`} className="pointer-events-none absolute left-1/2 top-1/2 size-0"><Sparkburst count={16} radius={90} /></span>}
      {floats.map((f) => (
        <span key={f.key} className="pointer-events-none absolute left-1/2 top-1/3 z-(--z-raised) -translate-x-1/2 animate-[xpfloat_1.8s_ease-out_forwards] font-display text-title-3 font-semibold text-butter-700" aria-hidden>
          {f.text}
        </span>
      ))}

      {/* Characters act on their own; the only menu is for changing character or room. */}
      {actions === "menu" && links && (
        <div className="absolute bottom-3 right-3 z-(--z-raised)">
          <Menu label={`${c.name} options`}>
            <MenuTrigger>
              {(t) => (
                <button {...t} onPointerDown={stop} aria-label={`${c.name} options`}
                  className="glass glass-press grid size-11 place-items-center rounded-full text-primary-500">
                  <Sparkles className="size-[18px]" aria-hidden />
                </button>
              )}
            </MenuTrigger>
            <MenuContent side="top" align="end" className="w-56">
              <MenuLinkItem href="/characters" icon={<Shirt />}>Change character</MenuLinkItem>
              <MenuLinkItem href="/characters/customize" icon={<Palette />}>Customise room</MenuLinkItem>
            </MenuContent>
          </Menu>
        </div>
      )}
      {overlay}
    </div>
  );
}
