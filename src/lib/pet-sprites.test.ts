import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { COLUMNS, FRAME, SPRITES } from "./pet-sprites";
import { CHARACTERS } from "./characters";
import { BEHAVIORS } from "./avatars/behaviors";
import { avatars } from "../../content/catalog";
import { MOVES, movePlan, pickMove } from "@/components/characters/pet-routine";
import { cycleSeconds, rowFor } from "@/components/characters/pet-sprite";

/** Width and height from a PNG's IHDR chunk. */
function pngSize(file: string) {
  const b = readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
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
    expect(pngSize(join(process.cwd(), "public", "pets", `${id}.png`))).toEqual({ w: COLUMNS * FRAME, h: 16 * FRAME });
    for (const key of ["idle_South", "idle_East", "idle_West", "happy_South", "sleep_South", "walk_East", "walk_West"] as const) {
      const r = s.rows[key]!;
      expect(r.row).toBeGreaterThanOrEqual(0);
      expect(r.row).toBeLessThan(16);
      expect(r.frames).toBeGreaterThanOrEqual(6);
      expect(r.frames).toBeLessThanOrEqual(COLUMNS);
      expect(r.head).toHaveLength(r.frames);
    }
    expect(s.ground).toBeGreaterThan(40);
    expect(s.ground).toBeLessThanOrEqual(FRAME);
  });

  it("plays at the pack's 12 frames per second", () => {
    expect(cycleSeconds("cat", "sleep")).toBeCloseTo(1);
    expect(cycleSeconds("bunny", "idle")).toBeCloseTo(8 / 12);
    // Unknown sides fall back to facing you.
    expect(rowFor("cat", "sleep", "East")).toBe(SPRITES.cat.rows.sleep_South);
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
