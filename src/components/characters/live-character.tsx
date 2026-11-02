"use client";

import { useEffect, useRef, useState } from "react";
import { AvatarController } from "@/lib/avatars/controller";
import { behaviorFor } from "@/lib/avatars/behaviors";
import type { Pose } from "@/lib/avatars/types";
import { characterById, type Mood } from "@/lib/characters";
import { Avatar2D } from "@/components/avatars/avatar-2d";
import { cn } from "@/components/ui/primitives";

const place = (p: Pose) => ({ x: 100 + p.x * 60, y: 190, s: 1 });

/**
 * A small self-contained companion (the pop-up buddy, your partner in the study room).
 * Mood maps to behaviour: focus → studying, sleepy → napping, cheer → its celebration.
 */
export function LiveCharacter({ id, size, mood = "idle", accessory, className, title }: {
  id: string; size: number; mood?: Mood; accessory?: string | null; className?: string; title?: string;
}) {
  const c = characterById(id);
  const [ctrl] = useState(() => new AvatarController(behaviorFor(id), { room: false, reducedMotion: false }));
  const [active, setActive] = useState(true);
  const [reduced, setReduced] = useState(false);
  const el = useRef<SVGSVGElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read motion preferences once mounted
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduced");
    const node = el.current;
    if (!node) return;
    let onScreen = true;
    const update = () => setActive(onScreen && !document.hidden);
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; update(); });
    io.observe(node);
    document.addEventListener("visibilitychange", update);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, []);

  useEffect(() => {
    if (mood === "focus") ctrl.setMode("study");
    else if (mood === "sleepy") ctrl.setMode("rest");
    else {
      ctrl.setMode("idle");
      if (mood === "cheer") ctrl.perform([ctrl.behavior.celebrate]);
      if (mood === "happy") ctrl.perform([ctrl.behavior.reactions.xp]);
    }
  }, [mood, ctrl]);

  return (
    <svg ref={el} viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={title ?? c.name} className={cn("shrink-0 overflow-visible", className)}>
      <Avatar2D c={c} ctrl={ctrl} place={place} active={active} reduced={reduced} accessory={accessory} />
    </svg>
  );
}
