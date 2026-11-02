import { describe, expect, it } from "vitest";
import { AvatarController } from "./controller";
import { BEHAVIORS } from "./behaviors";
import { CLIPS } from "./actions";
import { REST_POSE } from "./types";

const seeded = (seed = 1) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

function run(c: AvatarController, seconds: number, fps = 60) {
  for (let i = 0; i < seconds * fps; i++) c.update(1 / fps);
}

describe("avatar behaviours", () => {
  it("defines all ten characters with valid, distinct clips", () => {
    expect(Object.keys(BEHAVIORS)).toHaveLength(10);
    const signatures = new Set<string>();
    for (const b of Object.values(BEHAVIORS)) {
      const ids = [...b.idlePool.flatMap((p) => p.split(">")), ...b.studyPool, b.celebrate, b.levelUp, ...b.reactions.click,
        b.reactions.hover, b.reactions.xp, b.reactions.streak, b.reactions.inactive, b.reactions.studyEnd];
      for (const id of ids) expect(CLIPS[id], `${b.id}: ${id}`).toBeDefined();
      expect(b.lines.click.length).toBeGreaterThanOrEqual(2);
      signatures.add(`${b.idlePool[0]}|${b.celebrate}`);
    }
    expect(signatures.size).toBe(10);
  });

  it("never produces invalid pose values over long idle runs", () => {
    for (const b of Object.values(BEHAVIORS)) {
      for (const room of [true, false]) {
        const c = new AvatarController(b, { room, reducedMotion: false, rng: seeded(7) });
        run(c, 90);
        for (const [k, v] of Object.entries(c.pose)) expect(Number.isFinite(v), `${b.id}.${k}`).toBe(true);
        expect(Math.abs(c.pose.x)).toBeLessThan(1.6);
      }
    }
  });

  it("plays varied idle actions instead of repeating one", () => {
    const states = new Set<string>();
    const c = new AvatarController(BEHAVIORS.hamster_white, { room: true, reducedMotion: false, rng: seeded(3), onState: (s) => states.add(s) });
    run(c, 120);
    expect(states.size).toBeGreaterThanOrEqual(3);
  });

  it("walks to the desk to study and comes home afterwards", () => {
    const c = new AvatarController(BEHAVIORS.cat, { room: true, reducedMotion: false, rng: seeded(5) });
    c.trigger({ type: "studyStart" });
    run(c, 6);
    expect(c.mode).toBe("study");
    expect(c.pose.x).toBeLessThan(-0.6);
    expect(c.pose.sit).toBeGreaterThan(0.8);
    c.trigger({ type: "studyEnd" });
    run(c, 8);
    expect(c.pose.x).toBeGreaterThan(0);
    expect(c.pose.sit).toBeLessThan(0.2);
  });

  it("reacts to clicks with a rotating line and naps when inactive", () => {
    const lines: string[] = [];
    const c = new AvatarController(BEHAVIORS.hamster_brown, { room: false, reducedMotion: false, rng: seeded(9), onSay: (l) => lines.push(l) });
    c.trigger({ type: "click" });
    run(c, 1);
    c.trigger({ type: "click" });
    expect(lines).toHaveLength(2);
    expect(lines[0]).not.toBe(lines[1]);
    c.trigger({ type: "inactive" });
    run(c, 5);
    expect(c.pose.sleep).toBeGreaterThan(0.8);
    expect(c.pose.eyeOpen).toBeLessThan(0.2);
    c.trigger({ type: "active" });
    run(c, 3);
    expect(c.pose.sleep).toBeLessThan(0.2);
  });

  it("stays still with reduced motion but still shows held states", () => {
    const c = new AvatarController(BEHAVIORS.bunny, { room: true, reducedMotion: true, rng: seeded(2) });
    run(c, 30);
    expect(c.pose.bodyY).toBeCloseTo(REST_POSE.bodyY, 3);
    c.trigger({ type: "studyStart" });
    run(c, 1);
    expect(c.pose.sit).toBeGreaterThan(0.9);
  });

  it("is frame-rate independent", () => {
    const a = new AvatarController(BEHAVIORS.elephant, { room: true, reducedMotion: false, rng: seeded(4) });
    const b = new AvatarController(BEHAVIORS.elephant, { room: true, reducedMotion: false, rng: seeded(4) });
    a.trigger({ type: "studyStart" });
    b.trigger({ type: "studyStart" });
    run(a, 5, 30);
    run(b, 5, 120);
    expect(Math.abs(a.pose.x - b.pose.x)).toBeLessThan(0.05);
  });
});
