import { characterById, type Mood } from "@/lib/characters";
import { SPECS, frame } from "@/lib/avatars/rig2d";
import { REST_POSE, type Pose } from "@/lib/avatars/types";
import { CharacterArt } from "@/components/avatars/sprites";
import { cn } from "@/components/ui/primitives";
import { LiveCharacter } from "./live-character";

/** Still poses for portraits (lists, nav, leaderboard). The same art the animated companions use. */
const MOOD_POSE: Record<Mood, Partial<Pose>> = {
  idle: {},
  happy: { smile: 1, headRoll: 0.08 },
  focus: { book: 1, armL: 0.38, armR: 0.38, headPitch: 0.2, sit: 1 },
  sleepy: { eyeOpen: 0, sleep: 0.6, headRoll: 0.1 },
  cheer: { smile: 1, armL: 1.3, armR: 1.3, earL: -0.3, earR: -0.3 },
};

const noBind = () => undefined;

/**
 * Original 2D character illustration. Pure SVG: no network requests, scales crisply.
 * `animated` swaps in a small live companion (client component) that idles on its own.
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
  if (animated) return <LiveCharacter id={c.id} size={size} mood={mood} accessory={accessory} className={className} title={title} />;
  const f = frame({ ...REST_POSE, ...MOOD_POSE[mood] }, SPECS[c.species], 0);
  const small = size < 56;
  return (
    <svg viewBox={small ? "8 2 184 192" : "0 0 200 200"} width={size} height={size} role="img" aria-label={title ?? c.name}
      className={cn("shrink-0 overflow-visible", className)}>
      {tint && <circle cx="100" cy="112" r="88" fill={tint} opacity="0.75" />}
      {!small && <ellipse cx="100" cy="191" rx="44" ry="6" fill="#3a2a40" opacity="0.1" />}
      <CharacterArt c={c} f={f} bind={noBind} accessory={accessory} />
    </svg>
  );
}
