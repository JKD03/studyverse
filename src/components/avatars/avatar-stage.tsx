"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { BookOpen, Footprints, Hand, Moon, Palette, PartyPopper, Shirt, Sparkles, ToyBrick } from "lucide-react";
import { AvatarController, type AvatarMode } from "@/lib/avatars/controller";
import { behaviorFor } from "@/lib/avatars/behaviors";
import { registerStage, useAvatarEvents } from "@/lib/avatars/events";
import type { AvatarEvent, Pose } from "@/lib/avatars/types";
import { characterById, type CharacterDef } from "@/lib/characters";
import { cn } from "@/components/ui/primitives";
import { FloatingActionBar } from "@/components/ui/glass";
import { Menu, MenuContent, MenuGroup, MenuItem, MenuLinkItem, MenuRadioItem, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { usePresence } from "@/components/ui/use-presence";
import { Sparkburst } from "@/components/ui/sparkburst";
import { Avatar2D, type Placement } from "./avatar-2d";
import { Pedestal, RoomBack } from "./room-2d";

const INACTIVE_MS = 3 * 60_000;

/** Small animals are drawn smaller; scale them so every companion has similar presence. */
const SIZE: Record<string, number> = { hamster: 1.25, pig: 1.05, cat: 1.05, elephant: 1.05, bunny: 1, human: 1 };

/** What "Play" does for each species (and what it's called in the menu's hint). */
function playFor(c: CharacterDef): { hint: string; clips: string[] } {
  switch (c.species) {
    case "hamster": return { hint: "Seeds", clips: ["walkSnack", "nibbleSeed", "storeSeed"] };
    case "pig": return { hint: "Snack", clips: ["walkSnack", "nibbleSnack"] };
    case "bunny": return { hint: "Carrot", clips: ["walkSnack", "carrotSnack"] };
    case "cat": return { hint: "Toy", clips: ["pawTap", "catStretch"] };
    case "elephant": return { hint: "Stomp", clips: ["walkCenter", "stomp"] };
    default: return { hint: c.id === "yuji" ? "Shadowbox" : "Stretch", clips: c.id === "yuji" ? ["walkCenter", "shadowbox"] : ["walkCenter", "armStretch"] };
  }
}

type Activity = "study" | "walk" | "play" | "rest" | "celebrate";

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
  /** Floating action controls: a compact menu button, an always-visible bar, or none. */
  actions?: "menu" | "bar" | false;
  /** Show "Change character" and "Customise room" in the menu (the signed-in study corner). */
  links?: boolean;
  overlay?: ReactNode;
  className?: string;
  /** Exposes the controller so callers can trigger previews. */
  controllerRef?: React.RefObject<AvatarController | null>;
}

export function AvatarStage({
  avatarId, variant = "pedestal", mode = "idle", decor = [], height = 300, animated = true, reducedMotion = false,
  accessory, listen = true, greet = false, actions = "menu", links = false, overlay, className, controllerRef,
}: AvatarStageProps) {
  const c = characterById(avatarId);
  const room = variant === "room";
  const [bubble, setBubble] = useState<{ text: string; key: number; open: boolean } | null>(null);
  const bubblePresence = usePresence(!!bubble?.open, 160);
  const [burst, setBurst] = useState(0);
  // The activity picked from the menu, shown as checked until the companion settles back to idle.
  const [activity, setActivity] = useState<Activity | null>(null);
  const [floats, setFloats] = useState<{ key: number; text: string }[]>([]);
  const [visible, setVisible] = useState(true);
  const [osReduced, setOsReduced] = useState(false);
  // Narrow (phone-shaped) rooms zoom in on the furniture instead of showing a tiny room.
  const [narrow, setNarrow] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const bubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduced = reducedMotion || osReduced || !animated;

  const [ctrl] = useState(() => new AvatarController(behaviorFor(avatarId), { room, reducedMotion: reducedMotion || !animated }));

  useEffect(() => {
    ctrl.setCallbacks({
      onSay: (text) => {
        setBubble({ text, key: Date.now(), open: true });
        if (bubbleTimer.current) clearTimeout(bubbleTimer.current);
        bubbleTimer.current = setTimeout(() => setBubble((b) => (b ? { ...b, open: false } : b)), 3400);
      },
      onState: (state) => { if (state === "idle") setActivity(null); },
    });
  }, [ctrl]);

  useEffect(() => {
    if (controllerRef) controllerRef.current = ctrl;
  }, [ctrl, controllerRef]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the OS setting once mounted
    setOsReduced(mq.matches);
  }, []);

  // Controlled mode (study / idle / rest) from the page.
  const firstMode = useRef(true);
  useEffect(() => {
    if (firstMode.current && mode === "idle") { firstMode.current = false; return; }
    firstMode.current = false;
    ctrl.trigger({ type: mode === "study" ? "studyStart" : mode === "rest" ? "inactive" : "studyEnd" });
  }, [mode, ctrl]);

  useEffect(() => {
    if (!greet) return;
    const t = setTimeout(() => ctrl.trigger({ type: "click" }), 700);
    return () => clearTimeout(t);
  }, [greet, ctrl]);

  const onEvent = useCallback((e: AvatarEvent) => {
    if (!listen) return;
    ctrl.trigger(e);
    // Sparks only for real milestones the server confirmed, never for clicks or idle play.
    if (e.type === "achievement" || e.type === "levelUp" || e.type === "streak" || e.type === "challenge") setBurst(Date.now());
    if (e.type === "xp" && e.amount) {
      const key = Date.now() + Math.random();
      setFloats((f) => [...f.slice(-2), { key, text: `+${e.amount} XP` }]);
      setTimeout(() => setFloats((f) => f.filter((x) => x.key !== key)), 1800);
    }
  }, [ctrl, listen]);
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

  // Relax after a long period without input; never claims to know whether you're studying.
  useEffect(() => {
    if (!listen) return;
    let resting = false;
    let timer = setTimeout(() => { resting = true; ctrl.trigger({ type: "inactive" }); }, INACTIVE_MS);
    const activity = () => {
      clearTimeout(timer);
      if (resting) { resting = false; ctrl.trigger({ type: "active" }); }
      timer = setTimeout(() => { resting = true; ctrl.trigger({ type: "inactive" }); }, INACTIVE_MS);
    };
    const events = ["pointerdown", "keydown", "wheel"] as const;
    events.forEach((e) => window.addEventListener(e, activity, { passive: true }));
    return () => { clearTimeout(timer); events.forEach((e) => window.removeEventListener(e, activity)); };
  }, [ctrl, listen]);

  useEffect(() => () => { if (bubbleTimer.current) clearTimeout(bubbleTimer.current); }, []);

  const size = SIZE[c.species] ?? 1;
  const place = useMemo(() => (room
    ? (p: Pose): Placement => ({ x: 400 + p.x * 180, y: 300 + p.z * 50, s: 0.76 * (1 + p.z * 0.22) * size })
    : (p: Pose): Placement => ({ x: 150 + p.x * 170, y: 262 + p.z * 30, s: 1.02 * size })), [room, size]);

  const b = behaviorFor(avatarId);
  const play = playFor(c);
  const studyClip = b.studyPool[0];
  const activities: { id: Activity; label: string; hint?: string; icon: ReactNode; clips: string[] }[] = [
    { id: "study", label: "Study", icon: <BookOpen />, clips: room ? ["walkDesk", studyClip] : [studyClip] },
    { id: "walk", label: "Walk", icon: <Footprints />, clips: room ? ["walkCenter", "lookAround", "walkSnack", "walkHome"] : ["walkCenter", "lookAround", "walkHome"] },
    { id: "play", label: "Play", hint: play.hint, icon: <ToyBrick />, clips: play.clips },
    { id: "rest", label: "Rest", icon: <Moon />, clips: room ? ["walkRest", "napBall"] : ["napBall"] },
    { id: "celebrate", label: "Celebrate", icon: <PartyPopper />, clips: [b.celebrate] },
  ];
  const run = (a: (typeof activities)[number]) => { setActivity(a.id); ctrl.perform(a.clips); };
  const current: Activity | null = activity ?? (mode === "study" ? "study" : mode === "rest" ? "rest" : null);
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <div ref={container} className={cn("relative select-none", className)} style={{ height }}>
      <button type="button" aria-label={`${c.name}. Press to say hi.`}
        onClick={() => ctrl.trigger({ type: "click" })}
        onPointerEnter={() => listen && ctrl.trigger({ type: "hover" })}
        className={cn("absolute inset-x-0 top-0 block w-full cursor-pointer overflow-hidden", actions === "bar" ? "bottom-14" : "bottom-0")}
        style={{ borderRadius: "inherit" }}>
        <svg viewBox={room ? (narrow ? "110 24 580 340" : "0 0 800 360") : "0 0 300 300"} preserveAspectRatio={room ? "xMidYMid meet" : "xMidYMax meet"}
          className="absolute inset-0 size-full" aria-hidden>
          {room ? <RoomBack decor={decor} snack={c.species === "hamster" ? "seeds" : c.species === "bunny" ? "carrot" : "cookie"} /> : <Pedestal />}
          <Avatar2D key={avatarId} c={c} ctrl={ctrl} place={place} active={visible} reduced={reduced} accessory={accessory} />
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

      {actions === "menu" && (
        <div className="absolute bottom-3 right-3 z-(--z-raised)">
          <Menu label={`${c.name}'s activities`}>
            <MenuTrigger>
              {(t) => (
                <button {...t} onPointerDown={stop} aria-label={`${c.name}'s activities`}
                  className="glass glass-press grid size-11 place-items-center rounded-full text-primary-500 data-[state=open]:bg-white/85 data-[state=open]:text-primary-700 dark:data-[state=open]:bg-white/20">
                  <Sparkles className="size-[18px] transition-transform duration-(--dur-base) ease-out-strong in-data-[state=open]:rotate-45" aria-hidden />
                </button>
              )}
            </MenuTrigger>
            <MenuContent side="top" align="end" className="w-56">
              <MenuItem icon={<Hand />} onSelect={() => ctrl.trigger({ type: "click" })}>Say hi</MenuItem>
              <MenuSeparator />
              <MenuGroup label="Activities">
                {activities.map((a) => (
                  <MenuRadioItem key={a.id} checked={current === a.id} icon={a.icon} hint={a.hint} onSelect={() => run(a)}>{a.label}</MenuRadioItem>
                ))}
              </MenuGroup>
              {links && (
                <>
                  <MenuSeparator />
                  <MenuLinkItem href="/characters" icon={<Shirt />}>Change character</MenuLinkItem>
                  <MenuLinkItem href="/characters/customize" icon={<Palette />}>Customise room</MenuLinkItem>
                </>
              )}
            </MenuContent>
          </Menu>
        </div>
      )}
      {actions === "bar" && (
        <FloatingActionBar label={`${c.name}'s activities`} className="absolute bottom-2 left-1/2 z-(--z-raised) max-w-[calc(100%-1rem)] -translate-x-1/2 overflow-x-auto [scrollbar-width:none]">
          {activities.map((a) => (
            <button key={a.id} type="button" onClick={() => run(a)} aria-pressed={current === a.id}
              className="glass-press flex shrink-0 items-center gap-1 rounded-full px-2 py-1.5 text-xs font-bold text-ink-soft hover:text-ink aria-pressed:text-ink pointer-coarse:py-2.5 [&>svg]:size-4 [&>svg]:text-primary-500">
              {a.icon}{a.label}
            </button>
          ))}
        </FloatingActionBar>
      )}
      {overlay}
    </div>
  );
}
