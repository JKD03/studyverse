import type { CSSProperties } from "react";
import { CELL, COLUMNS, FPS, FRAME, PAD, ROWS, SPRITES, STILLS, sheetFrames, type PetAnim, type PetSide, type SheetRow, type SpriteData } from "@/lib/pet-sprites";
import { AccessoryOn } from "@/components/avatars/accessories";

/** Stage units per sprite pixel: the 64px frame is drawn 192 units tall on the 200×200 stage. */
export const PET_SCALE = 3;
const INSET = 0.35;
/** One breath, asleep: slower than the pack plays it, which looks like panting. */
const BREATH = 1.6;

export const spriteFor = (id: string | null | undefined): SpriteData => SPRITES[id ?? ""] ?? SPRITES.bunny;
/** 324px frames, 162px ones for pets shown small, or just the portrait frames (a fraction of the size). */
export const sheetUrl = (id: string, detail: "full" | "small" | "still" = "full") => `/pets/${id}${detail === "full" ? "" : `-${detail}`}.webp`;

/** The sheet row for an animation and side (falls back to facing you, then to idling). */
export function rowFor(id: string, anim: PetAnim, side: PetSide = "South"): SheetRow {
  const r = spriteFor(id).rows;
  return r[`${anim}_${side}`] ?? r[`${anim}_South`] ?? r.idle_South!;
}
/** Seconds one pass through an animation takes: the pack's own timing, but calmer breathing. */
export const cycleSeconds = (id: string, anim: PetAnim, side: PetSide = "South") => (anim === "sleep" ? BREATH : rowFor(id, anim, side).frames / FPS);

/** The head's place in every frame of our sheet: between two drawings it is part way, unless the pet jumped. */
export function headPath(head: [number, number][], frames: number): [number, number][] {
  return Array.from({ length: frames }, (_, i) => {
    const at = (i * head.length) / frames, a = Math.floor(at), t = at - a;
    const p = head[a], q = head[(a + 1) % head.length];
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) > 6) return p;
    return [+(p[0] + (q[0] - p[0]) * t).toFixed(2), +(p[1] + (q[1] - p[1]) * t).toFixed(2)];
  });
}

/** Where the 64×64 frame sits on the stage so the feet rest on y=190. */
export function frameRect(id: string) {
  const s = spriteFor(id);
  const size = FRAME * PET_SCALE;
  return { x: 100 - (FRAME / 2) * PET_SCALE, y: 190 - s.ground * PET_SCALE, size };
}

/**
 * A square viewBox around the pet: its front view (`portrait`) or everything it ever covers, with
 * `pad` times the room. Returns the centre and side too, for backdrops.
 */
export function fitBox(id: string, which: "portrait" | "box" = "box", pad = 1.1) {
  const r = frameRect(id);
  const [x0, y0, x1, y1] = spriteFor(id)[which];
  const side = Math.max(x1 - x0, y1 - y0) * PET_SCALE * pad;
  const cx = r.x + ((x0 + x1) / 2) * PET_SCALE, cy = r.y + ((y0 + y1) / 2) * PET_SCALE;
  return { cx, cy, side, viewBox: `${cx - side / 2} ${cy - side / 2} ${side} ${side}` };
}

/**
 * One pet on the shared 200×200 stage (feet on y=190), playing one row of its sprite sheet: an
 * animation (idle, happy, sleep, walk) seen from one side. `cycles` 0 loops; otherwise it plays that
 * many passes. With `still` it holds one of the pack's drawings (`frame`), from the small portrait
 * file when it's there. The sheet steps with a CSS animation (`.sv-sheet` in globals.css), so this is
 * plain markup that renders on the server. Pass `small` when it's shown at about 80px or less.
 * Accessories follow the head frame by frame.
 */
export function PetSprite({ id, anim = "idle", side = "South", cycles = 0, still = false, frame = 0, small = false, accessory, playKey = 0 }: {
  id: string; anim?: PetAnim; side?: PetSide; cycles?: number; still?: boolean; frame?: number; small?: boolean; accessory?: string | null; playKey?: number;
}) {
  const s = spriteFor(id);
  const r = frameRect(id);
  const row = rowFor(id, anim, side);
  const n = sheetFrames(anim, row.frames);
  const head = headPath(row.head, n);
  const f = Math.round((Math.min(frame, row.frames - 1) * n) / row.frames);
  const y = -row.row * CELL;
  const portrait = still && side === "South" ? STILLS.findIndex(([a, i]) => a === anim && i === frame) : -1;
  const timing: CSSProperties = { animationDuration: `${cycleSeconds(id, anim, side)}s`, animationIterationCount: cycles || "infinite", animationTimingFunction: `steps(${n})` };
  const sheet: CSSProperties = still
    ? { transform: portrait >= 0 ? `translate(${-portrait * CELL}px, 0px)` : `translate(${-f * CELL}px, ${y}px)` }
    : { ...timing, transform: `translate(0px, ${y}px)`, ["--row" as string]: `${y}px`, ["--end" as string]: `${-n * CELL}px` };
  const base = head[0];
  // Eyes sit a little below the top of the head; a scarf goes lower still, round the neck.
  const drop = s.eyeDx * 1.7 + (accessory === "scarf" ? s.eyeDx * 1.4 : 0);
  const own = accessory === "glasses" && side === "South" ? s.glasses : undefined;
  const accName = `sv-acc-${id}-${anim}-${side}`;
  return (
    <g data-anim={anim} data-side={side}>
      {/* Clipped a hair inside the frame so scaling never lets the neighbouring row or column bleed in. */}
      <svg x={r.x + (INSET - PAD) * PET_SCALE} y={r.y + (INSET - PAD) * PET_SCALE} width={(CELL - 2 * INSET) * PET_SCALE} height={(CELL - 2 * INSET) * PET_SCALE}
        viewBox={`${INSET} ${INSET} ${CELL - 2 * INSET} ${CELL - 2 * INSET}`} overflow="hidden">
        <image key={`${anim}-${side}-${playKey}`} href={sheetUrl(id, portrait >= 0 ? "still" : small ? "small" : "full")}
          width={CELL * (portrait >= 0 ? STILLS.length : COLUMNS)} height={CELL * (portrait >= 0 ? 1 : ROWS)} preserveAspectRatio="none"
          className={still ? undefined : "sv-sheet"} style={sheet} />
      </svg>
      {accessory && (
        <g transform={`translate(${r.x} ${r.y}) scale(${PET_SCALE})`}>
          {!still && (
            <style>{`@keyframes ${accName}{${head.map(([x, t], i) => `${(i * 100) / n}%{transform:translate(${x - base[0]}px,${t - base[1]}px)}`).join("")}100%{transform:translate(${head[n - 1][0] - base[0]}px,${head[n - 1][1] - base[1]}px)}}`}</style>
          )}
          <g key={`${anim}-${side}-${playKey}`} style={still ? { transform: `translate(${head[f][0] - base[0]}px, ${head[f][1] - base[1]}px)` }
            : { ...timing, animationName: accName, animationTimingFunction: "steps(1, end)" }}>
            <AccessoryOn kind={accessory} x={base[0]} y={base[1] + (own?.drop ?? drop)} dx={own?.dx ?? s.eyeDx} />
          </g>
        </g>
      )}
    </g>
  );
}
