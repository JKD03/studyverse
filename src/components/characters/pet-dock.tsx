"use client";

import { useRef, type PointerEvent } from "react";
import { CHARACTERS } from "@/lib/characters";
import { prefersReducedMotion } from "@/lib/motion";
import { PlayfulPet } from "./playful-pet";

const REACH = 170; // px either side of the pointer that feel it
const GROWTH = 0.42;

/**
 * The companions in a glass dock. On wide screens it magnifies like the macOS Dock: each pet grows
 * with its distance to the pointer and the glass stretches to make room. Click one to say hi.
 */
export function PetDock() {
  const list = useRef<HTMLUListElement>(null);
  // Resting centres, read once on entry: measuring while things grow would chase its own tail.
  const centres = useRef<number[] | null>(null);
  const items = () => [...(list.current?.children ?? [])] as HTMLElement[];
  const move = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion() || !matchMedia("(min-width: 64rem)").matches) return;
    centres.current ??= items().map((li) => { const b = li.getBoundingClientRect(); return b.left + b.width / 2; });
    items().forEach((li, i) => {
      const d = Math.abs(e.clientX - centres.current![i]);
      const s = d < REACH ? 1 + GROWTH * (0.5 + 0.5 * Math.cos((d / REACH) * Math.PI)) : 1;
      li.style.setProperty("--s", s.toFixed(3));
    });
  };
  const leave = () => {
    centres.current = null;
    items().forEach((li) => li.style.removeProperty("--s"));
  };
  return (
    <ul ref={list} onPointerMove={move} onPointerLeave={leave} aria-label="Companions"
      className="glass dock stagger grid grid-cols-5 gap-1.5 rounded-[var(--radius-hero)] p-3 sm:gap-2 sm:p-4 lg:flex">
      {CHARACTERS.map((c) => (
        <li key={c.id} className="tile grid aspect-square place-items-center rounded-[1.25rem] lg:size-[5.25rem]" title={c.name}>
          <PlayfulPet id={c.id} size={64} className="size-full p-1" />
        </li>
      ))}
    </ul>
  );
}
