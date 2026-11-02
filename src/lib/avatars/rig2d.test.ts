import { afterEach, describe, expect, it, vi } from "vitest";
import { CHARACTERS } from "@/lib/characters";
import { CLIPS } from "./actions";
import { BEHAVIORS } from "./behaviors";
import { AvatarController } from "./controller";
import { SPECS, frame } from "./rig2d";
import { subscribeTick, tickerSize } from "./ticker";
import { REST_POSE } from "./types";

describe("2D rig", () => {
  it("produces finite transforms for every character through every clip", () => {
    for (const c of CHARACTERS) {
      const spec = SPECS[c.species];
      for (const clip of Object.values(CLIPS)) {
        for (const t of [0, 0.25, 0.5, 0.75, 1]) {
          const f = frame({ ...REST_POSE, ...clip.pose(t, t * clip.duration) }, spec, t * 3);
          for (const v of Object.values(f.tf)) expect(v).not.toMatch(/NaN|Infinity/);
          for (const v of Object.values(f.op)) expect(Number.isFinite(v)).toBe(true);
        }
      }
    }
  });

  it("hides props at rest and shows them when the pose asks", () => {
    const spec = SPECS.hamster;
    const rest = frame(REST_POSE, spec, 0);
    expect(rest.op.book).toBe(0);
    expect(rest.op.seed).toBe(0);
    expect(rest.op.eyesShut).toBe(0);
    const nibbling = frame({ ...REST_POSE, ...CLIPS.nibbleSeed.pose(0.5, 1.7) }, spec, 1);
    expect(nibbling.op.seed).toBeGreaterThan(0.5);
    const asleep = frame({ ...REST_POSE, eyeOpen: 0, sleep: 1 }, spec, 0);
    expect(asleep.op.eyesShut).toBe(1);
  });

  it("gives every character idle actions of its own and only uses known clips", () => {
    const pools = Object.values(BEHAVIORS).map((b) => new Set(b.idlePool));
    for (const b of Object.values(BEHAVIORS)) {
      for (const id of [...b.idlePool, ...b.studyPool, b.celebrate, b.levelUp, ...Object.values(b.reactions).flat()]) {
        for (const step of id.split(">")) expect(CLIPS[step], `${b.id}: ${step}`).toBeDefined();
      }
    }
    // No two characters share an identical idle pool.
    const keys = pools.map((p) => [...p].sort().join());
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("walks to the snack plate and back home", () => {
    const ctrl = new AvatarController(BEHAVIORS.hamster_white, { room: true, reducedMotion: false, rng: () => 0.5 });
    ctrl.perform(["walkSnack", "nibbleSeed"]);
    let seenSeed = false;
    for (let i = 0; i < 400; i++) { ctrl.update(1 / 30); if (ctrl.pose.seed > 0.5) seenSeed = true; }
    expect(seenSeed).toBe(true);
    expect(Math.abs(ctrl.pose.x - 0.15)).toBeLessThan(0.1);
  });
});

describe("animation ticker", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("runs one shared loop and stops when the last companion leaves", () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { frames.push(cb); return frames.length; });
    const cancel = vi.fn();
    vi.stubGlobal("cancelAnimationFrame", cancel);
    const a = vi.fn(), b = vi.fn();
    const offA = subscribeTick(a);
    const offB = subscribeTick(b);
    expect(frames).toHaveLength(1);
    frames[0](16);
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).toHaveBeenCalledTimes(1);
    offA();
    offB();
    expect(tickerSize()).toBe(0);
    expect(cancel).toHaveBeenCalled();
  });
});
