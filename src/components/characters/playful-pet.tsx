"use client";

import { useEffect, useRef, useState } from "react";
import { CharacterSvg } from "./character-svg";
import { Sparkburst } from "@/components/ui/sparkburst";
import { cn } from "@/components/ui/primitives";
import { characterById, type Mood } from "@/lib/characters";

/** A live pet you can poke: it hops, sparks fly and it does its happy wiggle. Purely for fun. */
export function PlayfulPet({ id, size, mood = "idle", accessory, className, label }: {
  id: string | null | undefined; size: number; mood?: Mood; accessory?: string | null; className?: string; label?: string;
}) {
  const [hops, setHops] = useState(0);
  const [cheering, setCheering] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const poke = () => {
    setHops((n) => n + 1);
    setCheering(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCheering(false), 1600);
  };
  return (
    <button type="button" onClick={poke} aria-label={label ?? `Say hi to ${characterById(id).name}`}
      className={cn("relative grid place-items-center rounded-[inherit]", className)}>
      {/* Two identical keyframes under two names, so every poke restarts the hop without remounting the pet. */}
      <span className="block" style={hops ? { animation: `${hops % 2 ? "hop-a" : "hop-b"} 620ms var(--ease-out-strong)` } : undefined}>
        <CharacterSvg id={id} size={size} mood={cheering ? "cheer" : mood} accessory={accessory} animated className="h-auto max-w-full" />
      </span>
      {hops > 0 && <Sparkburst key={hops} count={12} radius={size * 0.7} />}
    </button>
  );
}
