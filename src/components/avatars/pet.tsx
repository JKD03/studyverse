"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { EyeOff, Settings2, Shuffle } from "lucide-react";
import { AvatarController } from "@/lib/avatars/controller";
import { behaviorFor } from "@/lib/avatars/behaviors";
import { useAvatarEvents } from "@/lib/avatars/events";
import type { AvatarEvent, Pose } from "@/lib/avatars/types";
import { characterById } from "@/lib/characters";
import type { PetPrefs } from "@/lib/theme";
import { cn } from "@/components/ui/primitives";
import { usePresence } from "@/components/ui/use-presence";
import { Sparkburst } from "@/components/ui/sparkburst";
import { useToast } from "@/components/ui/toast";
import { updatePreferences } from "@/app/actions/activity";
import { Avatar2D, type Placement } from "./avatar-2d";

export interface PetAction { id: string; label: string; message: string; clips: (b: ReturnType<typeof behaviorFor>) => string[] }

/** What a tap can do. Each plays real rig animation, never just a different picture. */
export const PET_ACTIONS: PetAction[] = [
  { id: "greet", label: "Saying hi", message: "Ready to solve some problems?", clips: (b) => [b.reactions.click[0], "lookAtUser"] },
  { id: "type", label: "Typing on a tiny laptop", message: "Let's get some work done!", clips: () => ["typeLaptop"] },
  { id: "think", label: "Thinking it over", message: "Hmm… two pointers, or a hash map?", clips: () => ["lookAround"] },
  { id: "sleep", label: "Taking a nap", message: "Time for a tiny break!", clips: () => ["napBall"] },
  { id: "celebrate", label: "Celebrating", message: "You're making progress!", clips: (b) => [b.celebrate] },
  { id: "read", label: "Reading notes", message: "Notes first, then code.", clips: () => ["read"] },
  { id: "stretch", label: "Stretching", message: "Stretch break. Shoulders down.", clips: () => ["stretchSmall"] },
];

const SPEECH_GAP_MS = 75_000; // unsolicited bubbles at most this often
const NAP_MS = 9_000;
const place = (p: Pose): Placement => ({ x: 100 + p.x * 60, y: 192 + p.z * 10, s: 1 });

/**
 * The companion: a small character floating bottom-right on every page. Tap it for a random
 * action and a little glass card; it also reacts to real events (XP, solves, sessions,
 * achievements). Bubbles are rare and stay quiet while you're in a test or a problem.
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
  const b = behaviorFor(avatarId);
  const [osReduced, setOsReduced] = useState(false);
  const still = reducedMotion || osReduced || !prefs.idle;
  const [ctrl] = useState(() => new AvatarController(b, { room: false, reducedMotion: reducedMotion || !prefs.idle }));
  const [visible, setVisible] = useState(true);
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState<{ label: string; message: string }>({ label: "Hanging out", message: "Tap me any time." });
  const [bubble, setBubble] = useState<{ text: string; key: number; open: boolean } | null>(null);
  const [burst, setBurst] = useState(0);
  const lastSpoke = useRef(0);
  const lastAction = useRef("");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const bubblePresence = usePresence(!!bubble?.open, 160);
  const card = usePresence(open, 160);
  const quiet = /^\/(assess\/|problems\/|mock-interview\/|topics\/[^/]+\/test)/.test(path);
  const toast = useToast();
  const [, start] = useTransition();

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the OS setting once mounted
    setOsReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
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

  const run = useCallback((a: PetAction) => {
    lastAction.current = a.id;
    setCurrent({ label: a.label, message: a.message });
    ctrl.perform(a.clips(b));
    if (a.id === "sleep") timers.current.push(setTimeout(() => { if (lastAction.current === "sleep") ctrl.perform(["stretchSmall"]); }, NAP_MS));
    if (a.id === "celebrate") setBurst(Date.now());
  }, [ctrl, b]);

  const random = useCallback(() => {
    const pool = PET_ACTIONS.filter((a) => a.id !== lastAction.current);
    const a = pool[Math.floor(Math.random() * pool.length)];
    run(a);
    return a;
  }, [run]);

  // Greets once per visit when you open the dashboard.
  useEffect(() => {
    if (path !== "/dashboard") return;
    try { if (sessionStorage.getItem("sv:pet:greeted")) return; sessionStorage.setItem("sv:pet:greeted", "1"); } catch { /* storage unavailable */ }
    const t = setTimeout(() => {
      run(PET_ACTIONS[0]);
      say(b.lines.welcome[0] ?? PET_ACTIONS[0].message, false);
    }, 900);
    return () => clearTimeout(t);
  }, [path, run, say, b]);

  // Real events only: these come from server-confirmed rewards and session changes.
  const onEvent = useCallback((e: AvatarEvent) => {
    const pick = (lines: string[]) => lines[Math.floor(Math.random() * lines.length)];
    ctrl.trigger(e);
    switch (e.type) {
      case "xp": case "problemSolved":
        setCurrent({ label: "Celebrating", message: e.amount ? `+${e.amount} XP. Nice work!` : "Nice work!" });
        say(e.amount ? `Nice work! +${e.amount} XP` : pick(b.lines.xp), false);
        break;
      case "achievement": case "levelUp": case "streak": case "challenge":
        setCurrent({ label: "Celebrating", message: "That's a milestone!" });
        setBurst(Date.now());
        say(pick(e.type === "levelUp" ? b.lines.levelUp : b.lines.streak), false);
        break;
      case "studyStart":
        setCurrent({ label: "Studying with you", message: "Focus mode on." });
        say(pick(b.lines.study), false);
        break;
      case "studyEnd":
        setCurrent({ label: "Happy wiggle", message: "Session done!" });
        say(pick(b.lines.studyEnd), false);
        break;
    }
  }, [ctrl, b, say]);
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

  return (
    <div ref={root} data-testid="pet"
      className="pointer-events-none fixed bottom-[calc(5.9rem+env(safe-area-inset-bottom))] right-3 z-(--z-pet) flex flex-col items-end md:bottom-5 md:right-5">
      {card.mounted && (
        <div role="dialog" aria-label={`${c.name}`} data-state={card.state} style={{ ["--origin" as string]: "100% 100%" }}
          className="glass-thick presence pointer-events-auto mb-2 w-64 rounded-[var(--radius-menu)] p-3.5" data-testid="pet-card">
          <p className="text-caption font-bold text-muted">{c.name}</p>
          <p className="mt-0.5 text-callout font-bold text-ink" data-testid="pet-action">{current.label}</p>
          <p className="text-footnote text-ink-soft">{current.message}</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button type="button" onClick={() => { const a = random(); say(a.message, true); }} data-testid="pet-random"
              className="inline-flex items-center gap-1.5 rounded-full bg-primary-500 px-3 py-1.5 text-footnote font-bold text-white transition-transform duration-(--dur-fast) active:scale-95 pointer-coarse:py-2.5">
              <Shuffle className="size-3.5" aria-hidden />Random action
            </button>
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
          className="glass-bubble presence relative mb-2 mr-2 max-w-52 rounded-2xl px-3 py-2 text-footnote font-semibold text-ink [&::after]:left-auto [&::after]:right-6">
          {bubble.text}
        </div>
      )}
      <button type="button" data-testid="pet-button" aria-expanded={open} aria-label={`${c.name}, your companion. Tap for a random action.`}
        onClick={() => { const a = random(); if (!open) say(a.message, true); setOpen((o) => !o); }}
        className={cn("glass specular pointer-events-auto relative size-[46px] rounded-full p-0.5 transition-transform duration-(--dur-fast) ease-out active:scale-95 sm:size-16 lg:size-[76px]",
          open && "shadow-[0_0_0_2px_var(--color-primary-300),var(--glass-shadow)]")}>
        <svg viewBox="-12 -18 224 224" className="relative z-[1] size-full" aria-hidden>
          <Avatar2D c={c} ctrl={ctrl} place={place} active={visible} reduced={still} accessory={accessory} />
        </svg>
        {burst > 0 && <Sparkburst key={burst} count={12} radius={44} />}
      </button>
    </div>
  );
}
