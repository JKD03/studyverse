import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CELL, COLUMNS, FRAME, ROWS, SPRITES, STILLS, sheetFrames, type PetAnim } from "./pet-sprites";
import { CHARACTERS } from "./characters";
import { BEHAVIORS } from "./avatars/behaviors";
import { avatars } from "../../content/catalog";
import { MOVES, movePlan, pickMove } from "@/components/characters/pet-routine";
import { cycleSeconds, headPath, rowFor } from "@/components/characters/pet-sprite";

/** Width and height from an extended WebP's header (24 bits each, stored one less). */
function webpSize(file: string) {
  const b = readFileSync(join(process.cwd(), "public", "pets", file));
  expect(b.toString("latin1", 12, 16)).toBe("VP8X");
  return { w: b.readUIntLE(24, 3) + 1, h: b.readUIntLE(27, 3) + 1 };
}

describe("pets", () => {
  it("every pet has a sheet, a voice and a catalogue row", () => {
    const ids = CHARACTERS.map((c) => c.id).sort();
    expect(Object.keys(SPRITES).sort()).toEqual(ids);
    expect(Object.keys(BEHAVIORS).sort()).toEqual(ids);
    expect(avatars.map((a) => a.id).sort()).toEqual(ids);
    for (const a of avatars) expect(CHARACTERS.find((c) => c.id === a.id)?.collection).toBe(a.collection);
  });

  it.each(Object.entries(SPRITES))("%s's sheet has every row it plays", (id, s) => {
    expect(webpSize(`${id}.webp`)).toEqual({ w: COLUMNS * CELL * 4.5, h: ROWS * CELL * 4.5 });
    expect(webpSize(`${id}-small.webp`)).toEqual({ w: COLUMNS * CELL * 2.25, h: ROWS * CELL * 2.25 });
    expect(webpSize(`${id}-still.webp`)).toEqual({ w: STILLS.length * CELL * 5.5, h: CELL * 5.5 });
    for (const key of ["idle_South", "idle_East", "idle_West", "happy_South", "sleep_South", "walk_East", "walk_West"] as const) {
      const r = s.rows[key]!;
      expect(r.row).toBeGreaterThanOrEqual(0);
      expect(r.row).toBeLessThan(ROWS);
      expect(r.frames).toBeGreaterThanOrEqual(6);
      expect(sheetFrames(key.split("_")[0] as PetAnim, r.frames)).toBeLessThanOrEqual(COLUMNS);
      expect(r.head).toHaveLength(r.frames);
    }
    expect(s.ground).toBeGreaterThan(40);
    expect(s.ground).toBeLessThanOrEqual(FRAME);
  });

  it("keeps the pack's timing, with calmer breathing asleep", () => {
    expect(cycleSeconds("cat", "sleep")).toBeCloseTo(1.6);
    expect(cycleSeconds("bunny", "idle")).toBeCloseTo(8 / 12);
    // Unknown sides fall back to facing you.
    expect(rowFor("cat", "sleep", "East")).toBe(SPRITES.cat.rows.sleep_South);
  });

  it("moves accessories half way on in-between frames, but not across a jump", () => {
    expect(headPath([[10, 10], [12, 14]], 4)).toEqual([[10, 10], [11, 12], [12, 14], [11, 12]]);
    expect(headPath([[10, 10], [30, 10]], 4)[1]).toEqual([10, 10]);
  });

  it("moves fill their time with whole loops", () => {
    for (const id of Object.keys(SPRITES)) {
      const plan = movePlan(id, MOVES.celebrate);
      expect(Number.isInteger(plan.cycles)).toBe(true);
      expect(plan.seconds).toBeGreaterThanOrEqual(2);
      expect(plan.seconds).toBeLessThanOrEqual(3.5);
      expect(movePlan(id, MOVES.greet).cycles).toBe(1);
    }
  });

  it("never repeats what it just did, and sometimes just idles", () => {
    for (let i = 0; i < 40; i++) expect(pickMove("nap", () => i / 40)?.id).not.toBe("nap");
    expect(pickMove(null, () => 0.999)).toBeNull();
  });
});
