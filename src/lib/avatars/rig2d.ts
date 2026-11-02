import type { Species } from "@/lib/characters";
import type { Pose } from "./types";

/**
 * 2D rig maths. Characters are layered SVG drawn in a 200×200 box with the feet on y=190.
 * Every animated part is a <g> with a pivot; `frame()` turns a Pose into SVG transform strings and
 * opacities, which the renderer writes straight to the DOM each animation frame (no React renders).
 */
export type Pt = readonly [number, number];

export interface RigSpec {
  ground: Pt;
  neck: Pt;
  /** Where the face features sit; head yaw slides them sideways for a turn-of-the-head illusion. */
  eyeY: number;
  earL?: Pt; earR?: Pt;
  armL?: Pt; armR?: Pt;
  legL?: Pt; legR?: Pt;
  tail?: Pt;
  trunk?: [Pt, Pt, Pt];
  cheekL?: Pt; cheekR?: Pt;
  /** Degrees an arm turns per unit of armL/armR (inwards, then over the head). */
  armDeg: number;
  /** Pixels a foot lifts during a step. */
  stepLift: number;
  /** Ear behaviour: long ears rotate, elephant ears flap outwards. */
  earDeg: number;
  /** Extra outward droop of the ears while asleep (bunny ears fold down). */
  earSleep: number;
  /** Squash while sleeping: hamsters curl into a ball, people slump. */
  sleepSquash: number;
  /** Book / notebook / laptop / snack anchor (in front of the chest). */
  hold: Pt;
  /** Top of the head, used for accessories and effects. */
  top: Pt;
  headR: number;
}

const animal = { armDeg: 105, stepLift: 6, earDeg: 40, earSleep: 0, sleepSquash: 0.16 };

export const SPECS: Record<Species, RigSpec> = {
  bunny: {
    ...animal, ground: [100, 190], neck: [100, 140], eyeY: 104, earL: [86, 74], earR: [114, 74], earSleep: 62,
    armL: [82, 142], armR: [118, 142], legL: [80, 180], legR: [120, 180], tail: [128, 176],
    cheekL: [76, 117], cheekR: [124, 117], hold: [100, 154], top: [100, 64], headR: 40,
  },
  cat: {
    ...animal, ground: [100, 190], neck: [100, 142], eyeY: 106, earL: [74, 80], earR: [126, 80], earDeg: 30,
    armL: [88, 148], armR: [112, 148], legL: [74, 184], legR: [126, 184], tail: [126, 178],
    cheekL: [74, 120], cheekR: [126, 120], hold: [100, 156], top: [100, 70], headR: 44,
  },
  elephant: {
    ...animal, ground: [100, 190], neck: [100, 138], eyeY: 100, earL: [74, 96], earR: [126, 96], earDeg: 10,
    legL: [82, 168], legR: [118, 168], tail: [134, 168], trunk: [[100, 114], [100, 130], [100, 146]],
    cheekL: [76, 116], cheekR: [124, 116], hold: [100, 154], top: [100, 69], headR: 40, armDeg: 0, stepLift: 4,
  },
  pig: {
    ...animal, ground: [100, 190], neck: [100, 140], eyeY: 102, earL: [74, 78], earR: [126, 78], earDeg: 26,
    armL: [80, 146], armR: [120, 146], legL: [84, 178], legR: [116, 178], tail: [134, 164],
    cheekL: [72, 118], cheekR: [128, 118], hold: [100, 156], top: [100, 72], headR: 40,
  },
  hamster: {
    ...animal, ground: [100, 190], neck: [100, 158], eyeY: 120, earL: [68, 94], earR: [132, 94], earDeg: 18,
    armL: [90, 154], armR: [110, 154], legL: [78, 186], legR: [122, 186],
    cheekL: [66, 137], cheekR: [134, 137], hold: [100, 164], top: [100, 86], headR: 44, armDeg: 95, stepLift: 3, sleepSquash: 0.2,
  },
  human: {
    ...animal, ground: [100, 190], neck: [100, 124], eyeY: 90, armL: [77, 134], armR: [123, 134], legL: [89, 168], legR: [111, 168],
    hold: [100, 150], top: [100, 40], headR: 42, armDeg: 112, stepLift: 5, earDeg: 0, sleepSquash: 0.06,
  },
};

export type PartName =
  | "root" | "head" | "face" | "eyes" | "eyesShut" | "mouthN" | "mouthS" | "mouthF"
  | "earL" | "earR" | "armL" | "armR" | "legL" | "legR" | "tail" | "trunk1" | "trunk2" | "trunk3"
  | "nose" | "cheekL" | "cheekR"
  | "book" | "write" | "pencil" | "laptop" | "seed" | "snack" | "toy" | "orb" | "swordHand" | "swordBack"
  | "sparkles" | "zzz" | "z1" | "z2" | "z3" | "bubbles" | "b1" | "b2" | "b3";

export const PART_NAMES: PartName[] = [
  "root", "head", "face", "eyes", "eyesShut", "mouthN", "mouthS", "mouthF", "earL", "earR", "armL", "armR", "legL", "legR",
  "tail", "trunk1", "trunk2", "trunk3", "nose", "cheekL", "cheekR", "book", "write", "pencil", "laptop", "seed", "snack", "toy",
  "orb", "swordHand", "swordBack", "sparkles", "zzz", "z1", "z2", "z3", "bubbles", "b1", "b2", "b3",
];

export interface Frame {
  tf: Partial<Record<PartName, string>>;
  op: Partial<Record<PartName, number>>;
}

const r1 = (n: number) => Math.round(n * 100) / 100;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const DEG = 180 / Math.PI;

function rot(a: number, [x, y]: Pt) {
  return Math.abs(a) < 0.01 ? "" : `rotate(${r1(a)} ${x} ${y})`;
}
function scl(sx: number, sy: number, [x, y]: Pt) {
  return Math.abs(sx - 1) < 0.002 && Math.abs(sy - 1) < 0.002 ? "" : `translate(${x} ${y}) scale(${r1(sx * 1000) / 1000} ${r1(sy * 1000) / 1000}) translate(${-x} ${-y})`;
}
function mv(x: number, y: number) {
  return Math.abs(x) < 0.01 && Math.abs(y) < 0.01 ? "" : `translate(${r1(x)} ${r1(y)})`;
}
const join = (...parts: string[]) => parts.filter(Boolean).join(" ");

/** Converts a pose into transforms for one character. `t` (seconds) drives looping effects. */
export function frame(p: Pose, s: RigSpec, t: number): Frame {
  const tf: Frame["tf"] = {};
  const op: Frame["op"] = {};

  // Whole body: hop height, sitting/sleeping drop, roll, squash and stretch, a flat "turn" for spins.
  const spin = Math.cos(p.spin);
  const turn = Math.sign(spin || 1) * Math.max(0.12, Math.abs(spin));
  const sx = (1 + p.squash * 0.8) * turn;
  const sy = (1 - p.squash) * (1 + p.standUp * 0.15) * (1 - p.sit * 0.05) * (1 - p.sleep * s.sleepSquash) * (1 - p.lean * 0.08);
  tf.root = join(mv(0, -p.bodyY * 120 + p.sit * 3), rot((p.roll + p.lean * 0.15) * DEG * 0.8, s.ground), scl(sx, sy, s.ground));

  // Head: roll, nod and the sleepy slump.
  tf.head = join(mv(0, p.headPitch * 12 + p.lean * 10 + p.sleep * 9), rot(p.headRoll * DEG * 0.7 + p.sleep * 12, s.neck));
  // Face features slide with yaw (and towards the walking direction) to suggest turning.
  const yaw = clamp(p.headYaw * 18 + Math.sin(p.facing) * 9, -16, 16);
  tf.face = mv(yaw, p.headPitch * 7);

  const open = clamp(p.eyeOpen, 0, 1);
  tf.eyes = scl(1, Math.max(0.08, open), [100, s.eyeY]);
  op.eyes = open > 0.2 ? 1 : 0;
  op.eyesShut = open > 0.2 ? 0 : 1;
  op.mouthS = p.smile > 0.45 ? 1 : 0;
  op.mouthF = p.smile < -0.25 ? 1 : 0;
  op.mouthN = p.smile > 0.45 || p.smile < -0.25 ? 0 : 1;

  if (s.earL && s.earR) {
    const flap = 1 + p.earFlap * 0.35;
    tf.earL = join(rot(-(p.earL * s.earDeg + p.sleep * s.earSleep), s.earL), scl(flap, 1, s.earL));
    tf.earR = join(rot(p.earR * s.earDeg + p.sleep * s.earSleep, s.earR), scl(flap, 1, s.earR));
  }

  // Arms turn inwards (holding, grooming) and keep going overhead for big cheers.
  const walkSwing = Math.sin(p.legPhase) * p.legAmp * 14;
  if (s.armL && s.armR) {
    tf.armL = rot(-(p.armL * s.armDeg) + walkSwing, s.armL);
    tf.armR = rot(p.armR * s.armDeg + p.armSwing * 22 + walkSwing, s.armR);
  }

  if (s.legL && s.legR) {
    const liftL = Math.max(0, Math.sin(p.legPhase)) * p.legAmp * s.stepLift;
    const liftR = Math.max(0, Math.sin(p.legPhase + Math.PI)) * p.legAmp * s.stepLift;
    const fold = 1 - p.sit * 0.35 - p.sleep * 0.4;
    tf.legL = join(mv(0, -liftL), scl(1, fold, s.legL));
    tf.legR = join(mv(0, -liftR), scl(1, fold, s.legR));
  }

  if (s.tail) tf.tail = join(rot(p.tail * 32 + p.tailCurl * 14 + Math.sin(t * 1.3) * 3, s.tail), scl(1 + p.tailCurl * 0.12, 1 + p.tailCurl * 0.12, s.tail));
  if (s.trunk) {
    const sway = Math.sin(t * 1.1) * 3;
    tf.trunk1 = rot(p.trunk * 38 + sway, s.trunk[0]);
    tf.trunk2 = rot(p.trunk * 40 + sway, s.trunk[1]);
    tf.trunk3 = rot(p.trunk * 44 + sway * 1.5, s.trunk[2]);
  }
  tf.nose = mv(0, -p.nose * 1.6);
  if (s.cheekL && s.cheekR) {
    const c = 1 + p.cheek * 0.28;
    tf.cheekL = scl(c, c, s.cheekL);
    tf.cheekR = scl(c, c, s.cheekR);
  }

  // Props fade and scale in so they never pop.
  const prop = (name: PartName, v: number, at: Pt = s.hold) => {
    const k = clamp(v, 0, 1);
    op[name] = k < 0.04 ? 0 : Math.min(1, k * 1.6);
    tf[name] = scl(0.6 + 0.4 * k, 0.6 + 0.4 * k, at);
  };
  prop("book", p.book);
  prop("write", p.write);
  tf.pencil = mv(Math.sin(t * 13) * 2.2 * p.write, Math.cos(t * 9) * 0.8 * p.write);
  prop("laptop", p.laptop);
  prop("seed", p.seed);
  prop("snack", p.snack);
  op.toy = p.toy > 0.04 ? Math.min(1, p.toy * 1.6) : 0;
  tf.toy = mv(Math.sin(t * 2.1) * 3, Math.sin(t * 3.3) * 4);
  op.orb = p.orb > 0.04 ? Math.min(1, p.orb * 1.4) : 0;
  tf.orb = s.armL ? scl(0.7 + 0.3 * p.orb + Math.sin(t * 6) * 0.05, 0.7 + 0.3 * p.orb + Math.sin(t * 6) * 0.05, [s.armL[0] - 6, s.armL[1] + 40]) : "";
  op.swordHand = clamp(p.sword * 1.8 - 0.4, 0, 1);
  op.swordBack = 1 - (op.swordHand ?? 0);

  op.sparkles = p.sparkle > 0.03 ? Math.min(1, p.sparkle * 1.5) : 0;
  tf.sparkles = join(rot(t * 40, s.top), scl(0.6 + 0.4 * p.sparkle, 0.6 + 0.4 * p.sparkle, s.top));

  op.zzz = p.zzz > 0.05 ? Math.min(1, p.zzz * 1.4) : 0;
  (["z1", "z2", "z3"] as const).forEach((z, i) => {
    const k = (t * 0.32 + i / 3) % 1;
    tf[z] = mv(k * 18, -k * 34);
    op[z] = Math.sin(k * Math.PI);
  });
  op.bubbles = p.bubbles > 0.04 ? Math.min(1, p.bubbles * 1.4) : 0;
  (["b1", "b2", "b3"] as const).forEach((b, i) => {
    const k = (t * 0.45 + i * 0.33) % 1;
    tf[b] = mv(Math.sin(k * 6 + i) * 6, -k * 60);
    op[b] = Math.sin(k * Math.PI);
  });

  return { tf, op };
}
