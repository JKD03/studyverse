// Frakassets Free Pets Pack (CC BY 4.0, credit "Frakassets"), redrawn with fur and in-between frames
// by scripts/build-pets.py, which must agree with ROWS, COLUMNS, CELL, STILLS and sheetFrames below.
// Measurements are in the pack's own 64px units: `row` on our sheet, `frames` the pack drew, `ground`
// the row the feet stand on, `box` the area the pet ever covers, `portrait` its idle front view (for
// cropping portraits), and `head` the top-centre of the head in each drawing (for accessories).

export type PetAnim = "idle" | "happy" | "sleep" | "walk";
export type PetSide = "South" | "East" | "West";
export interface SheetRow { row: number; frames: number; head: [number, number][] }
export interface SpriteData { source: string; ground: number; box: [number, number, number, number]; portrait: [number, number, number, number]; eyeDx: number;
  /** Where glasses go when it faces you, if its eyes aren't in the usual place: half the gap between them, and how far below the top of the head. */
  glasses?: { dx: number; drop: number };
  rows: Record<`${PetAnim}_${PetSide}`, SheetRow | undefined> }

/** Drawings per second in the pack; our sheets hold two frames for each. */
export const FPS = 12;
export const FRAME = 64;
/** Room our sheets add on every side of a frame, so fur can stick out, and the size that makes. */
export const PAD = 4;
export const CELL = FRAME + 2 * PAD;
export const COLUMNS = 16;
export const ROWS = 7;
/** The frames on <id>-still.webp, for portraits: animation (facing you) and the pack's frame number. */
export const STILLS: [PetAnim, number][] = [["idle", 0], ["sleep", 0], ["happy", 2], ["happy", 3]];
/** Frames on our sheet: one in-between per drawing, except sleep, whose 12 are spread over a full row. */
export const sheetFrames = (anim: PetAnim, drawn: number) => (anim === "sleep" ? COLUMNS : drawn * 2);

export const SPRITES: Record<string, SpriteData> = {
  bunny: { source: "bunny-white", ground: 56, box: [6, 3, 58, 63], portrait: [16, 11, 46, 63], eyeDx: 4.3, rows: {
    idle_South: { row: 0, frames: 8, head: [[31.5, 12], [31.5, 11], [30.5, 11], [31.5, 11], [31.5, 12], [31.4, 13], [31.3, 13], [31.4, 12]] },
    idle_East: { row: 1, frames: 8, head: [[36.3, 7], [36.2, 6], [36.2, 6], [36.2, 6], [36.3, 7], [36.7, 8], [36.6, 8], [36.7, 8]] },
    idle_West: { row: 2, frames: 8, head: [[26.7, 7], [26.3, 6], [27.3, 6], [26.3, 6], [26.7, 7], [26.7, 8], [27.0, 8], [26.8, 8]] },
    happy_South: { row: 3, frames: 8, head: [[31.5, 12], [31.3, 10], [28.7, 5], [28.2, 5], [30.1, 9], [31.5, 15], [31.5, 8], [31.5, 10]] },
    sleep_South: { row: 4, frames: 12, head: [[31.5, 21], [31.5, 20], [31.5, 20], [31.5, 20], [31.5, 20], [31.5, 20], [31.5, 21], [31.5, 21], [31.5, 21], [31.5, 21], [31.5, 21], [31.5, 21]] },
    walk_East: { row: 5, frames: 6, head: [[36.3, 7], [40.3, 8], [39.0, 5], [32.2, 3], [31.0, 3], [33.1, 6]] },
    walk_West: { row: 6, frames: 6, head: [[26.7, 7], [22.7, 8], [24.0, 5], [30.8, 3], [32.0, 3], [29.9, 6]] },
  } as SpriteData["rows"] },
  cat: { source: "cat-orange", ground: 57, box: [6, 6, 58, 61], portrait: [16, 14, 48, 60], eyeDx: 4.6, rows: {
    idle_South: { row: 0, frames: 8, head: [[31.3, 16], [31.7, 15], [32.3, 15], [32.9, 15], [32.9, 15], [30.5, 14], [30.0, 14], [30.6, 16]] },
    idle_East: { row: 1, frames: 8, head: [[46.1, 7], [45.9, 6], [45.1, 7], [45.2, 7], [44.7, 7], [45.9, 7], [45.8, 8], [46.8, 8]] },
    idle_West: { row: 2, frames: 8, head: [[16.9, 7], [17.1, 6], [17.0, 8], [16.9, 9], [17.1, 8], [19.1, 6], [18.3, 7], [17.2, 7]] },
    happy_South: { row: 3, frames: 6, head: [[30.3, 18], [34.7, 17], [34.9, 8], [31.5, 6], [27.8, 11], [29.8, 17]] },
    sleep_South: { row: 4, frames: 12, head: [[34.3, 28], [34.2, 29], [34.3, 29], [34.2, 29], [34.3, 29], [34.2, 29], [34.3, 28], [34.3, 28], [34.4, 28], [34.2, 28], [34.4, 28], [34.3, 28]] },
    walk_East: { row: 5, frames: 6, head: [[45.6, 7], [47.0, 6], [44.2, 6], [45.6, 7], [46.9, 7], [44.5, 7]] },
    walk_West: { row: 6, frames: 6, head: [[17.4, 7], [16.1, 7], [18.5, 7], [17.4, 7], [16.0, 6], [18.8, 6]] },
  } as SpriteData["rows"] },
  duckling: { source: "duckling-yellow", ground: 57, box: [6, 1, 58, 62], portrait: [14, 10, 50, 60], eyeDx: 5.1, rows: {
    idle_South: { row: 0, frames: 8, head: [[31.5, 11], [31.3, 11], [30.9, 12], [30.6, 11], [31.6, 11], [32.0, 11], [32.2, 11], [32.3, 10]] },
    idle_East: { row: 1, frames: 8, head: [[35.9, 9], [36.9, 8], [36.2, 10], [36.0, 11], [35.9, 9], [37.0, 8], [36.2, 9], [35.2, 9]] },
    idle_West: { row: 2, frames: 8, head: [[27.1, 9], [26.1, 8], [26.7, 8], [27.7, 9], [27.1, 9], [26.0, 9], [27.0, 10], [27.9, 11]] },
    happy_South: { row: 3, frames: 8, head: [[31.5, 11], [32.9, 1], [33.0, 6], [32.8, 14], [31.5, 11], [30.1, 1], [30.0, 6], [30.2, 14]] },
    sleep_South: { row: 4, frames: 12, head: [[34.1, 21], [34.2, 20], [34.3, 19], [34.4, 19], [34.3, 19], [34.2, 20], [34.1, 21], [34.3, 21], [34.1, 21], [34.1, 21], [34.1, 21], [34.3, 21]] },
    walk_East: { row: 5, frames: 8, head: [[35.3, 8], [35.3, 6], [35.9, 7], [35.3, 6], [35.3, 8], [35.6, 10], [36.2, 12], [35.6, 10]] },
    walk_West: { row: 6, frames: 8, head: [[27.7, 8], [27.4, 10], [26.8, 12], [27.4, 10], [27.7, 8], [27.7, 6], [27.1, 7], [27.7, 6]] },
  } as SpriteData["rows"] },
  fox: { source: "fox-red", ground: 55, box: [5, 8, 59, 59], portrait: [18, 17, 46, 58], eyeDx: 4.0, rows: {
    idle_South: { row: 0, frames: 8, head: [[31.3, 18], [31.7, 17], [32.7, 18], [32.8, 18], [32.9, 17], [30.4, 17], [30.0, 17], [30.3, 18]] },
    idle_East: { row: 1, frames: 8, head: [[44.5, 11], [44.9, 9], [43.6, 11], [44.3, 10], [43.5, 10], [45.2, 10], [45.2, 11], [45.0, 12]] },
    idle_West: { row: 2, frames: 8, head: [[18.5, 11], [18.1, 9], [17.2, 10], [17.1, 11], [17.8, 11], [20.0, 10], [19.5, 10], [18.9, 11]] },
    happy_South: { row: 3, frames: 6, head: [[30.3, 20], [34.8, 20], [33.3, 11], [31.5, 10], [31.2, 14], [27.5, 19]] },
    sleep_South: { row: 4, frames: 12, head: [[32.4, 30], [32.6, 30], [32.4, 30], [32.5, 30], [32.4, 30], [32.6, 30], [32.4, 30], [33.2, 29], [33.3, 29], [33.3, 29], [33.3, 29], [33.2, 29]] },
    walk_East: { row: 5, frames: 6, head: [[44.8, 10], [45.9, 9], [44.2, 8], [44.8, 10], [46.1, 10], [43.9, 10]] },
    walk_West: { row: 6, frames: 6, head: [[18.2, 10], [16.9, 10], [19.1, 10], [18.2, 10], [17.1, 9], [18.8, 8]] },
  } as SpriteData["rows"] },
  frog: { source: "frog-green", ground: 51, box: [4, 1, 62, 62], portrait: [5, 17, 59, 60], eyeDx: 7.7, rows: {
    idle_South: { row: 0, frames: 8, head: [[31.5, 18], [33.2, 19], [34.0, 18], [34.0, 17], [33.3, 18], [29.3, 19], [29.3, 18], [29.5, 17]] },
    idle_East: { row: 1, frames: 8, head: [[36.6, 12], [35.8, 11], [34.5, 11], [34.4, 11], [35.5, 11], [37.6, 13], [36.7, 14], [36.1, 14]] },
    idle_West: { row: 2, frames: 8, head: [[26.4, 12], [25.7, 13], [26.2, 14], [26.5, 14], [26.0, 13], [28.0, 11], [28.1, 11], [28.2, 11]] },
    happy_South: { row: 3, frames: 8, head: [[31.5, 19], [32.3, 16], [38.7, 5], [31.3, 1], [27.5, 2], [28.7, 13], [31.5, 19], [31.5, 21]] },
    sleep_South: { row: 4, frames: 12, head: [[31.5, 23], [31.5, 24], [31.5, 24], [31.5, 24], [31.5, 24], [31.5, 24], [31.5, 23], [31.5, 23], [31.5, 23], [31.5, 23], [31.5, 23], [31.5, 23]] },
    walk_East: { row: 5, frames: 8, head: [[36.6, 12], [36.1, 11], [34.1, 6], [33.5, 3], [34.2, 4], [35.2, 9], [36.3, 14], [36.8, 15]] },
    walk_West: { row: 6, frames: 8, head: [[26.4, 12], [26.9, 11], [28.9, 6], [29.5, 3], [28.8, 4], [27.8, 9], [26.7, 14], [26.2, 15]] },
  } as SpriteData["rows"] },
  hamster: { source: "hamster-golden", ground: 56, box: [9, 1, 55, 61], portrait: [14, 15, 50, 61], eyeDx: 5.1, rows: {
    idle_South: { row: 0, frames: 8, head: [[31.5, 17], [31.6, 18], [31.4, 17], [31.5, 15], [31.5, 16], [31.5, 16], [31.4, 16], [31.3, 15]] },
    idle_East: { row: 1, frames: 8, head: [[36.1, 12], [36.4, 13], [36.0, 12], [35.3, 11], [34.4, 12], [34.7, 13], [35.8, 12], [35.9, 10]] },
    idle_West: { row: 2, frames: 8, head: [[26.9, 12], [26.3, 13], [26.5, 12], [27.4, 11], [28.6, 12], [28.6, 14], [27.7, 12], [27.5, 10]] },
    happy_South: { row: 3, frames: 8, head: [[31.5, 17], [31.5, 5], [31.5, 1], [31.5, 12], [31.9, 16], [30.0, 14], [33.1, 14], [30.8, 16]] },
    sleep_South: { row: 4, frames: 12, head: [[31.5, 27], [31.5, 28], [31.5, 29], [31.5, 29], [31.5, 29], [31.5, 28], [31.5, 27], [31.5, 27], [31.5, 26], [31.5, 26], [31.5, 26], [31.5, 27]] },
    walk_East: { row: 5, frames: 6, head: [[37.1, 13], [38.1, 12], [37.6, 9], [37.1, 13], [38.0, 13], [37.8, 11]] },
    walk_West: { row: 6, frames: 6, head: [[25.9, 13], [25.0, 13], [25.2, 11], [25.9, 13], [24.9, 12], [25.4, 9]] },
  } as SpriteData["rows"] },
  hedgehog: { source: "hedgehog-brown", ground: 51, box: [3, 6, 61, 58], portrait: [10, 16, 54, 58], eyeDx: 6.3, glasses: { dx: 4.9, drop: 21.4 }, rows: {
    idle_South: { row: 0, frames: 8, head: [[31.5, 17], [31.5, 17], [31.5, 17], [31.5, 16], [31.5, 17], [31.5, 17], [31.5, 17], [31.5, 16]] },
    idle_East: { row: 1, frames: 8, head: [[28.9, 19], [28.8, 19], [29.2, 19], [28.8, 18], [29.1, 19], [28.7, 19], [28.7, 19], [28.7, 18]] },
    idle_West: { row: 2, frames: 8, head: [[34.1, 19], [34.3, 19], [34.3, 19], [34.3, 18], [33.9, 19], [34.2, 19], [33.9, 19], [34.2, 18]] },
    happy_South: { row: 3, frames: 8, head: [[31.5, 17], [31.5, 9], [31.5, 6], [31.5, 13], [31.5, 17], [32.3, 16], [30.7, 17], [31.6, 16]] },
    sleep_South: { row: 4, frames: 12, head: [[31.5, 15], [31.5, 14], [31.5, 14], [31.5, 14], [31.5, 14], [31.5, 14], [31.5, 15], [31.5, 15], [31.5, 16], [31.5, 16], [31.5, 16], [31.5, 15]] },
    walk_East: { row: 5, frames: 6, head: [[29.1, 19], [28.7, 18], [28.4, 17], [29.1, 19], [28.7, 19], [28.2, 18]] },
    walk_West: { row: 6, frames: 6, head: [[34.0, 19], [34.3, 19], [34.8, 18], [34.0, 19], [34.3, 18], [34.6, 17]] },
  } as SpriteData["rows"] },
  piglet: { source: "piglet-pink", ground: 54, box: [4, 6, 60, 60], portrait: [14, 16, 50, 59], eyeDx: 5.1, rows: {
    idle_South: { row: 0, frames: 8, head: [[31.5, 17], [31.7, 17], [31.6, 16], [31.7, 17], [31.5, 17], [31.3, 18], [31.4, 18], [31.3, 18]] },
    idle_East: { row: 1, frames: 8, head: [[42.2, 11], [42.3, 11], [42.7, 10], [42.3, 11], [42.2, 11], [42.0, 12], [42.0, 12], [42.5, 11]] },
    idle_West: { row: 2, frames: 8, head: [[20.8, 11], [20.4, 11], [19.9, 10], [20.4, 11], [20.8, 11], [21.1, 11], [21.5, 12], [21.1, 11]] },
    happy_South: { row: 3, frames: 8, head: [[31.5, 17], [31.5, 10], [31.5, 6], [31.5, 10], [31.5, 21], [34.0, 17], [26.4, 17], [34.0, 17]] },
    sleep_South: { row: 4, frames: 12, head: [[31.5, 24], [31.5, 24], [31.5, 24], [31.5, 23], [31.5, 24], [31.5, 24], [31.5, 24], [31.5, 25], [31.5, 25], [31.5, 25], [31.5, 25], [31.5, 25]] },
    walk_East: { row: 5, frames: 6, head: [[42.2, 10], [42.5, 11], [41.8, 9], [42.2, 10], [42.5, 11], [41.8, 9]] },
    walk_West: { row: 6, frames: 6, head: [[20.8, 10], [20.5, 11], [21.2, 9], [20.8, 10], [20.5, 11], [21.2, 9]] },
  } as SpriteData["rows"] },
  puppy: { source: "puppy-shiba", ground: 54, box: [6, 5, 58, 58], portrait: [13, 13, 51, 55], eyeDx: 5.4, rows: {
    idle_South: { row: 0, frames: 8, head: [[31.5, 14], [31.5, 13], [33.3, 14], [33.7, 14], [33.9, 14], [29.5, 13], [29.3, 14], [29.9, 14]] },
    idle_East: { row: 1, frames: 8, head: [[37.6, 9], [37.5, 9], [37.0, 9], [36.7, 9], [36.8, 8], [37.9, 9], [37.7, 10], [37.8, 11]] },
    idle_West: { row: 2, frames: 8, head: [[25.4, 9], [25.5, 9], [25.2, 10], [25.1, 11], [25.3, 10], [26.5, 8], [26.2, 8], [25.9, 9]] },
    happy_South: { row: 3, frames: 6, head: [[31.4, 17], [32.7, 15], [32.3, 8], [31.5, 5], [30.8, 10], [30.5, 17]] },
    sleep_South: { row: 4, frames: 12, head: [[30.2, 25], [30.1, 25], [30.1, 25], [30.1, 25], [30.1, 25], [30.1, 25], [30.2, 25], [30.2, 25], [30.3, 25], [30.2, 25], [30.3, 25], [30.2, 25]] },
    walk_East: { row: 5, frames: 6, head: [[37.4, 9], [38.1, 8], [37.0, 7], [37.4, 9], [38.3, 9], [37.5, 8]] },
    walk_West: { row: 6, frames: 6, head: [[25.6, 9], [24.7, 9], [25.5, 8], [25.6, 9], [24.9, 8], [26.0, 7]] },
  } as SpriteData["rows"] },
  turtle: { source: "turtle-green", ground: 52, box: [2, 10, 62, 59], portrait: [13, 18, 51, 57], eyeDx: 5.4, rows: {
    idle_South: { row: 0, frames: 8, head: [[31.5, 19], [34.4, 18], [35.7, 18], [35.6, 18], [33.1, 19], [28.0, 18], [27.8, 18], [28.8, 19]] },
    idle_East: { row: 1, frames: 8, head: [[46.6, 13], [46.5, 10], [45.5, 10], [45.0, 11], [46.6, 12], [46.0, 14], [45.5, 14], [45.6, 14]] },
    idle_West: { row: 2, frames: 8, head: [[16.4, 13], [16.6, 13], [17.7, 14], [18.1, 15], [16.6, 14], [16.8, 10], [17.3, 10], [17.4, 12]] },
    happy_South: { row: 3, frames: 8, head: [[31.5, 18], [34.5, 12], [35.7, 16], [33.4, 22], [31.5, 18], [28.5, 12], [27.3, 16], [29.6, 22]] },
    sleep_South: { row: 4, frames: 12, head: [[31.5, 28], [31.5, 28], [31.5, 27], [31.5, 27], [31.5, 27], [31.5, 28], [31.5, 28], [31.5, 28], [31.5, 29], [31.5, 29], [31.5, 29], [31.5, 28]] },
    walk_East: { row: 5, frames: 8, head: [[46.8, 12], [47.2, 11], [47.4, 11], [47.2, 11], [46.8, 12], [47.2, 13], [47.3, 14], [47.2, 13]] },
    walk_West: { row: 6, frames: 8, head: [[16.2, 12], [15.8, 13], [15.7, 14], [15.8, 13], [16.2, 12], [15.8, 11], [15.6, 11], [15.8, 11]] },
  } as SpriteData["rows"] },
};
