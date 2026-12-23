"use client";

import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { characterById, type Mood } from "@/lib/characters";
import { cn } from "@/components/ui/primitives";
import { PetSprite, fitBox } from "./pet-sprite";
import { usePet } from "./pet-routine";
import { useSheet } from "./use-sheet";

/** Reads the OS and app motion settings once mounted (the server render is always still). */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read motion preferences once mounted
    setReduced(prefersReducedMotion());
  }, []);
  return reduced;
}

/**
 * A small self-contained pet for heroes, onboarding and the study room: idles, wiggles, looks
 * around and naps on its own, says hi when hovered, celebrates when `mood` is "cheer", sleeps when "sleepy".
 * Still under reduced motion.
 */
export function LivePet({ id, size, mood = "idle", accessory, className, title }: {
  id: string; size: number; mood?: Mood; accessory?: string | null; className?: string; title?: string;
}) {
  const c = characterById(id);
  const reduced = useReducedMotion();
  const [onScreen, setOnScreen] = useState(true);
  const el = useRef<SVGSVGElement>(null);
  const pet = usePet(c.id, { enabled: !reduced && onScreen, auto: mood !== "sleepy" });
  const { setSleeping, celebrate } = pet;

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    let visible = true;
    const update = () => setOnScreen(visible && !document.hidden);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; update(); });
    io.observe(node);
    document.addEventListener("visibilitychange", update);
    return () => { io.disconnect(); document.removeEventListener("visibilitychange", update); };
  }, []);

  useEffect(() => {
    setSleeping(mood === "sleepy");
    if (mood === "cheer" && !reduced) celebrate();
  }, [mood, reduced, setSleeping, celebrate]);

  const v = pet.view;
  const small = size <= 80;
  const waiting = useSheet(c.id, small, reduced);
  // Frame everything it does here (front and side views) with a little room around it.
  return (
    <svg ref={el} viewBox={fitBox(c.id, "box", 1.12).viewBox} width={size} height={size} role="img" aria-label={title ?? c.name}
      onPointerEnter={() => { if (!reduced) pet.greet(); }} className={cn("shrink-0 overflow-visible", className)}>
      <PetSprite id={c.id} anim={v.anim} side={v.side} cycles={v.cycles} playKey={v.key} small={small} still={reduced} accessory={accessory} {...waiting} />
    </svg>
  );
}
