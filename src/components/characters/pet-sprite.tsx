import type { CSSProperties } from "react";
import { COLUMNS, FPS, FRAME, SPRITES, type PetAnim, type PetSide, type SheetRow, type SpriteData } from "@/lib/pet-sprites";
import { AccessoryOn } from "@/components/avatars/accessories";

/** Stage units per sprite pixel: the 64px frame is drawn 192 units tall on the 200×200 stage. */
export const PET_SCALE = 3;
const ROWS = 16;
const INSET = 0.35;

export const spriteFor = (id: string | null | undefined): SpriteData => SPRITES[id ?? ""] ?? SPRITES.bunny;
export const sheetUrl = (id: string) => `/pets/${id}.png`;

/** The sheet row for an animation and side (falls back to facing you, then to idling). */
export function rowFor(id: string, anim: PetAnim, side: PetSide = "South"): SheetRow {
  const r = spriteFor(id).rows;
  return r[`${anim}_${side}`] ?? r[`${anim}_South`] ?? r.idle_South!;
}
/** Seconds one pass through an animation takes, at the pack's 12 frames per second. */
export const cycleSeconds = (id: string, anim: PetAnim, side: PetSide = "South") => rowFor(id, anim, side).frames / FPS;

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
 * many passes. With `still` it shows a single frame. The sheet steps with a CSS animation
 * (`.sv-sheet` in globals.css), so this is plain markup that renders on the server. Pixel art stays
 * crisp (nearest-neighbour). Accessories follow the head frame by frame.
 */
export function PetSprite({ id, anim = "idle", side = "South", cycles = 0, still = false, frame = 0, accessory, playKey = 0 }: {
  id: string; anim?: PetAnim; side?: PetSide; cycles?: number; still?: boolean; frame?: number; accessory?: string | null; playKey?: number;
}) {
  const s = spriteFor(id);
  const r = frameRect(id);
  const row = rowFor(id, anim, side);
  const n = row.frames;
  const f = Math.min(frame, n - 1);
  const y = -row.row * FRAME;
  const timing: CSSProperties = { animationDuration: `${n / FPS}s`, animationIterationCount: cycles || "infinite", animationTimingFunction: `steps(${n})` };
  const sheet: CSSProperties = still
    ? { transform: `translate(${-f * FRAME}px, ${y}px)`, imageRendering: "pixelated" }
    : { ...timing, transform: `translate(0px, ${y}px)`, imageRendering: "pixelated", ["--row" as string]: `${y}px`, ["--end" as string]: `${-n * FRAME}px` };
  const head = row.head;
  const base = head[0];
  // Eyes sit a little below the top of the head; a scarf goes lower still, round the neck.
  const drop = s.eyeDx * 1.7 + (accessory === "scarf" ? s.eyeDx * 1.4 : 0);
  const accName = `sv-acc-${id}-${anim}-${side}`;
  return (
    <g data-anim={anim} data-side={side}>
      {/* Clipped a hair inside the frame so scaling never lets the neighbouring row or column bleed in. */}
      <svg x={r.x + INSET * PET_SCALE} y={r.y + INSET * PET_SCALE} width={(FRAME - 2 * INSET) * PET_SCALE} height={(FRAME - 2 * INSET) * PET_SCALE}
        viewBox={`${INSET} ${INSET} ${FRAME - 2 * INSET} ${FRAME - 2 * INSET}`} overflow="hidden">
        <image key={`${anim}-${side}-${playKey}`} href={sheetUrl(id)} width={FRAME * COLUMNS} height={FRAME * ROWS} preserveAspectRatio="none"
          className={still ? undefined : "sv-sheet"} style={sheet} />
      </svg>
      {accessory && (
        <g transform={`translate(${r.x} ${r.y}) scale(${PET_SCALE})`}>
          {!still && (
            <style>{`@keyframes ${accName}{${head.map(([x, t], i) => `${(i * 100) / n}%{transform:translate(${x - base[0]}px,${t - base[1]}px)}`).join("")}100%{transform:translate(${head[n - 1][0] - base[0]}px,${head[n - 1][1] - base[1]}px)}}`}</style>
          )}
          <g key={`${anim}-${side}-${playKey}`} style={still ? { transform: `translate(${head[f][0] - base[0]}px, ${head[f][1] - base[1]}px)` }
            : { ...timing, animationName: accName, animationTimingFunction: "steps(1, end)" }}>
            <AccessoryOn kind={accessory} x={base[0]} y={base[1] + drop} dx={s.eyeDx} />
          </g>
        </g>
      )}
    </g>
  );
}
