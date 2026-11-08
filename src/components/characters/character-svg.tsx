import { characterById, type Mood } from "@/lib/characters";
import { cn } from "@/components/ui/primitives";
import { PetSprite, fitBox } from "./pet-sprite";
import { LivePet } from "./live-pet";

/** Still portraits pick a frame from the pet's own sheets. */
const STILL: Record<Mood, { anim: "idle" | "sleep" | "happy"; frame: number }> = {
  idle: { anim: "idle", frame: 0 }, focus: { anim: "idle", frame: 0 }, sleepy: { anim: "sleep", frame: 0 },
  happy: { anim: "happy", frame: 2 }, cheer: { anim: "happy", frame: 3 },
};

/**
 * A pet portrait (lists, nav, leaderboard) from the pet's own sprite sheets. Small sizes crop to the
 * pet itself. `animated` swaps in a live pet that idles, wiggles, looks around and naps on its own.
 */
export function CharacterSvg({
  id, size = 96, mood = "idle", accessory, tint, animated = false, className, title,
}: {
  id: string | null | undefined;
  size?: number;
  mood?: Mood;
  accessory?: string | null;
  tint?: string | null;
  animated?: boolean;
  className?: string;
  title?: string;
}) {
  const c = characterById(id);
  if (animated) return <LivePet id={c.id} size={size} mood={mood} accessory={accessory} className={className} title={title ?? c.name} />;
  const small = size < 56;
  // Portraits frame the pet's front view: snug when small, with a little room when large.
  const { cx, cy, side, viewBox: box } = fitBox(c.id, "portrait", small ? 1.1 : 1.4);
  const still = STILL[mood];
  return (
    <svg viewBox={box} width={size} height={size} role="img" aria-label={title ?? c.name} className={cn("shrink-0 overflow-visible", className)}>
      {tint && <circle cx={cx} cy={cy} r={side * 0.46} fill={tint} opacity="0.75" />}
      <PetSprite id={c.id} anim={still.anim} frame={still.frame} still accessory={accessory} />
    </svg>
  );
}
