import type { ActionClip, PoseDelta } from "./types";

// Shape helpers. t is normalised [0,1]; s is seconds since the clip started.
const bell = (t: number) => Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
const wave = (s: number, hz: number) => Math.sin(s * hz * Math.PI * 2);
const pulse = (t: number, at: number, width = 0.12) => Math.max(0, 1 - Math.abs(t - at) / width);
const hops = (t: number, n: number) => Math.abs(Math.sin(t * Math.PI * n));
const smoothstep = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

function clip(id: string, state: ActionClip["state"], duration: number, pose: (t: number, s: number) => PoseDelta, extra: Partial<ActionClip> = {}): ActionClip {
  return { id, state, duration, pose, ...extra };
}

/** The shared library of procedural clips. Characters pick from it in behaviors.ts. */
export const CLIPS: Record<string, ActionClip> = Object.fromEntries([
  // ---- shared ---------------------------------------------------------
  clip("lookAround", "lookAround", 3.2, (t) => ({ headYaw: Math.sin(t * Math.PI * 2) * 0.6 * bell(t), headPitch: -0.08 * bell(t) })),
  clip("blinkSlow", "idle", 1.4, (t) => ({ eyeOpen: 1 - 0.9 * bell(t), headRoll: 0.12 * bell(t) })),
  clip("shiftWeight", "idle", 2, (t) => ({ roll: 0.1 * Math.sin(t * Math.PI * 2), x: 0.04 * Math.sin(t * Math.PI * 2) })),
  clip("wave", "interact", 1.6, (t, s) => ({ armR: 1.1 * bell(t), armSwing: 0.4 * wave(s, 3) * bell(t), smile: bell(t), headRoll: 0.12 * bell(t) })),
  clip("happyBounce", "play", 1.2, (t) => ({ bodyY: 0.12 * hops(t, 2), squash: -0.06 * hops(t, 2), smile: 1 })),
  clip("lookAtUser", "interact", 1.4, (t) => ({ headPitch: -0.12 * bell(t), headRoll: -0.15 * bell(t), smile: bell(t) })),
  clip("walkDesk", "walk", 0, () => ({}), { walkTo: "desk" }),
  clip("walkRest", "walk", 0, () => ({}), { walkTo: "rest" }),
  clip("walkHome", "returnToIdle", 0, () => ({}), { walkTo: "home" }),
  clip("walkCenter", "walk", 0, () => ({}), { walkTo: "center" }),
  clip("walkSnack", "walk", 0, () => ({}), { walkTo: "snack" }),
  clip("pickBook", "interact", 1.2, (t) => ({ lean: 0.3 * bell(t), headPitch: 0.3 * bell(t), armR: 0.6 * t, book: smoothstep(t) })),
  clip("putBook", "interact", 1.1, (t) => ({ lean: 0.3 * bell(t), headPitch: 0.25 * bell(t), armR: 0.6 * (1 - t), book: 1 - smoothstep(t) })),
  clip("write", "study", 4.5, (t, s) => ({ sit: 1, write: 1, headPitch: 0.3, armR: 0.45 + 0.08 * wave(s, 3), headYaw: 0.08 * Math.sin(s * 0.8), smile: 0.3 * pulse(t, 0.8, 0.2) })),
  clip("typeLaptop", "study", 5, (_t, s) => ({ sit: 1, laptop: 1, headPitch: 0.22, armL: 0.42 + 0.06 * wave(s, 4), armR: 0.42 - 0.06 * wave(s, 4.4) })),
  clip("crossArms", "idle", 3.2, (t) => ({ armL: 0.95 * bell(t), armR: 0.95 * bell(t), headRoll: 0.12 * bell(t), smile: 0.6 * bell(t) })),
  clip("confidentRead", "study", 4, (_t, s) => ({ book: 1, armL: 0.38, armR: 0.38, headRoll: 0.16, headPitch: 0.15, smile: 0.7, headYaw: 0.1 * Math.sin(s) })),
  clip("tinyHop", "celebrate", 1, (t) => ({ bodyY: 0.12 * hops(t, 1), squash: -0.05 * hops(t, 1), smile: 1 })),
  clip("headTilt", "interact", 1.8, (t) => ({ headRoll: 0.32 * bell(t), headPitch: -0.06 * bell(t), earL: 0.2 * bell(t) })),
  clip("peek", "lookAround", 2.6, (t) => ({ standUp: 0.45 * bell(t), lean: -0.1 * bell(t), headYaw: 0.4 * Math.sin(t * Math.PI * 2), nose: bell(t) })),
  clip("napBall", "sleep", 6, (t, s) => ({ sleep: bell(Math.min(1, t * 1.15)), eyeOpen: 0, zzz: bell(t), squash: 0.05 * bell(t) + 0.02 * wave(s, 0.35), earL: 0.6 * bell(t), earR: 0.6 * bell(t) })),
  clip("inspectDesk", "interact", 2.6, (t) => ({ headPitch: 0.35 * bell(t), lean: 0.15 * bell(t), armR: 0.5 * pulse(t, 0.55, 0.3) })),
  clip("sitRest", "sit", 4, (t) => ({ sit: bell(Math.min(1, t * 1.3)), headRoll: 0.08 * bell(t) })),
  clip("study", "study", 6, (_t, s) => ({ sit: 1, book: 1, headPitch: 0.28 + 0.04 * wave(s, 0.25), armL: 0.35, armR: 0.35 }), { hold: true }),
  clip("read", "study", 4, (t, s) => ({ sit: 1, book: 1, headPitch: 0.3, headYaw: 0.15 * Math.sin(s * 1.2), armR: 0.35 + 0.15 * pulse(t, 0.7) })),
  clip("nodStudy", "study", 2.4, (t) => ({ sit: 1, book: 1, headPitch: 0.3 + 0.2 * pulse(t, 0.4, 0.15) + 0.2 * pulse(t, 0.7, 0.15), smile: bell(t) })),
  clip("stretchSmall", "study", 2.4, (t) => ({ sit: 1, book: 1, armL: 1.2 * bell(t), armR: 1.2 * bell(t), headPitch: -0.2 * bell(t), eyeOpen: 1 - 0.7 * bell(t) })),
  clip("sleep", "sleep", 8, (_t, s) => ({ sleep: 1, eyeOpen: 0, zzz: 1, squash: 0.02 * wave(s, 0.3) }), { hold: true }),
  clip("levelUp", "levelUp", 2.6, (t) => ({ bodyY: 0.35 * hops(t, 3), spin: Math.PI * 2 * Math.min(1, t * 1.4), sparkle: bell(t), smile: 1, armL: 1.35 * bell(t), armR: 1.35 * bell(t) })),
  clip("confused", "interact", 2.2, (t, s) => ({ headRoll: 0.3 * bell(t), headYaw: 0.25 * wave(s, 0.8) * bell(t), smile: -0.5 * bell(t) })),

  // ---- bunny ------------------------------------------------------------
  clip("earTwitch", "idle", 1.4, (t) => ({ earL: 0.5 * pulse(t, 0.3), earR: 0.5 * pulse(t, 0.65), nose: bell(t) })),
  clip("noseWiggle", "idle", 1.6, (_t, s) => ({ nose: Math.abs(wave(s, 4)), headPitch: -0.06 })),
  clip("hop", "play", 1.3, (t) => ({ bodyY: 0.22 * hops(t, 1), squash: -0.1 * pulse(t, 0.1) - 0.1 * pulse(t, 0.95), z: 0.12 * Math.sin(t * Math.PI), earL: -0.3 * hops(t, 1), earR: -0.3 * hops(t, 1) })),
  clip("groomPaws", "sit", 3, (t, s) => ({ sit: bell(t), armL: 0.9 * bell(t), armR: 0.9 * bell(t), headPitch: 0.35 * bell(t) + 0.05 * wave(s, 2), eyeOpen: 1 - 0.5 * bell(t) })),
  clip("earsPerk", "interact", 1.4, (t) => ({ earL: -0.35 * bell(t), earR: -0.35 * bell(t), headPitch: -0.15 * bell(t), smile: bell(t), bodyY: 0.04 * bell(t) })),
  clip("carrotSnack", "play", 3.2, (t, s) => ({ sit: bell(t), snack: bell(Math.min(1, t * 1.2)), armL: 0.55 * bell(t), armR: 0.55 * bell(t), nose: Math.abs(wave(s, 4)) * bell(t), smile: 0.6 * bell(t) })),
  clip("doubleHop", "celebrate", 1.8, (t) => ({ bodyY: 0.3 * hops(t, 2), earL: -0.4 * hops(t, 2), earR: -0.4 * hops(t, 2), smile: 1, sparkle: bell(t) * 0.6 })),

  // ---- cat ----------------------------------------------------------------
  clip("tailSway", "idle", 3, (t, s) => ({ tail: 0.8 * wave(s, 0.6) * bell(t), tailCurl: 0.3 * bell(t) })),
  clip("earRotate", "idle", 1.8, (t) => ({ earL: 0.6 * pulse(t, 0.35, 0.25), earR: -0.6 * pulse(t, 0.6, 0.25), headYaw: 0.25 * bell(t) })),
  clip("groomPaw", "sit", 3.2, (t, s) => ({ sit: bell(t), armR: 1.1 * bell(t), headPitch: 0.3 * bell(t) + 0.1 * wave(s, 2.5) * bell(t), eyeOpen: 0.35 + 0.65 * (1 - bell(t)) })),
  clip("catStretch", "play", 2.8, (t) => ({ lean: 0.45 * bell(t), bodyY: -0.08 * bell(t), tail: 0.6 * bell(t), armL: 0.8 * bell(t), armR: 0.8 * bell(t), eyeOpen: 1 - 0.8 * bell(t) })),
  clip("purr", "interact", 2, (t, s) => ({ eyeOpen: 0.25, squash: 0.02 * wave(s, 7) * bell(t), smile: 1, tail: 0.4 * wave(s, 1.2), sparkle: 0.3 * bell(t) })),
  clip("pawTap", "play", 3, (t) => ({ toy: bell(Math.min(1, t * 1.1)), armR: 1.05 * (pulse(t, 0.3, 0.1) + pulse(t, 0.55, 0.1) + pulse(t, 0.8, 0.1)), headPitch: -0.2 * bell(t), headYaw: -0.25 * bell(t), tail: 0.5 * bell(t) })),
  clip("catLoaf", "sit", 4, (t, s) => ({ sit: bell(Math.min(1, t * 1.3)), eyeOpen: 1 - 0.55 * bell(t), tail: 0.3 * wave(s, 0.5), smile: 0.4 * bell(t) })),
  clip("unimpressed", "interact", 2, (t) => ({ eyeOpen: 1 - 0.55 * bell(t), smile: -0.6 * bell(t), headRoll: -0.12 * bell(t), tail: 0.6 * pulse(t, 0.6, 0.2) })),
  clip("tailFlick", "celebrate", 2, (t, s) => ({ lean: 0.3 * pulse(t, 0.3, 0.3), tail: 1.1 * wave(s, 2.5) * bell(t), bodyY: 0.12 * pulse(t, 0.7, 0.2), smile: 1, sparkle: bell(t) * 0.5 })),

  // ---- elephant -----------------------------------------------------------
  clip("trunkCurl", "idle", 2.6, (t) => ({ trunk: 1.1 * bell(t), headPitch: -0.05 * bell(t) })),
  clip("earFlap", "idle", 2.2, (_t, s) => ({ earFlap: 0.5 * Math.abs(wave(s, 1.4)) })),
  clip("sway", "idle", 3.4, (t, s) => ({ roll: 0.1 * wave(s, 0.6) * bell(t), headRoll: -0.08 * wave(s, 0.6) * bell(t), trunk: 0.3 * bell(t) })),
  clip("stomp", "play", 1.6, (t) => ({ bodyY: 0.08 * hops(t, 3), squash: -0.08 * hops(t, 3), earFlap: 0.6 * hops(t, 3) })),
  clip("trunkRead", "study", 4.5, (_t, s) => ({ book: 1, sit: 1, trunk: -0.55 + 0.08 * wave(s, 0.5), headPitch: 0.2, roll: 0.05 * wave(s, 0.3) })),
  clip("elephantBreak", "sit", 4, (t, s) => ({ sit: bell(Math.min(1, t * 1.3)), eyeOpen: 1 - 0.6 * bell(t), trunk: 0.4 * bell(t), earFlap: 0.15 * Math.abs(wave(s, 0.7)) })),
  clip("trunkUp", "celebrate", 2.6, (t) => ({ trunk: -1.2 * bell(t), headPitch: -0.25 * bell(t), earFlap: 0.6 * bell(t), sparkle: bell(t), smile: 1 })),

  // ---- pig ------------------------------------------------------------------
  clip("snoutWiggle", "idle", 1.6, (_t, s) => ({ nose: Math.abs(wave(s, 3.5)), headPitch: 0.05 })),
  clip("sniffGround", "interact", 2.8, (t, s) => ({ lean: 0.35 * bell(t), headPitch: 0.4 * bell(t), nose: Math.abs(wave(s, 4)) * bell(t) })),
  clip("tailCurl", "idle", 1.8, (t, s) => ({ tailCurl: bell(t), tail: 0.4 * wave(s, 2) })),
  clip("trot", "play", 1.8, (t) => ({ x: 0.25 * Math.sin(t * Math.PI), legAmp: bell(t), legPhase: t * 10, bodyY: 0.03 * hops(t, 6) })),
  clip("nibbleSnack", "play", 3.4, (t, s) => ({ sit: bell(t), snack: bell(Math.min(1, t * 1.2)), armL: 0.5 * bell(t), armR: 0.5 * bell(t), nose: Math.abs(wave(s, 5)) * bell(t), cheek: 0.5 * Math.abs(wave(s, 2)) * bell(t), smile: 0.8 * bell(t) })),
  clip("piggyWiggle", "celebrate", 2, (t, s) => ({ roll: 0.22 * wave(s, 3) * bell(t), tail: wave(s, 4), bodyY: 0.1 * hops(t, 2), bubbles: bell(t), smile: 1 })),

  // ---- hamsters ---------------------------------------------------------------
  clip("sniffAir", "idle", 1.8, (_t, s) => ({ nose: Math.abs(wave(s, 6)), headPitch: -0.2, standUp: 0.25 })),
  clip("cheekPuff", "idle", 1.6, (t) => ({ cheek: bell(t), eyeOpen: 1 - 0.3 * bell(t) })),
  clip("standLook", "lookAround", 3, (t) => ({ standUp: bell(Math.min(1, t * 1.2)), headYaw: 0.5 * Math.sin(t * Math.PI * 2), armL: 0.4 * bell(t), armR: 0.4 * bell(t) })),
  clip("washFace", "sit", 3, (t, s) => ({ standUp: 0.5 * bell(t), armL: 0.9 * bell(t) + 0.2 * wave(s, 3) * bell(t), armR: 0.9 * bell(t) - 0.2 * wave(s, 3) * bell(t), eyeOpen: 1 - 0.8 * bell(t), headPitch: 0.15 * bell(t) })),
  clip("scurry", "walk", 1.2, (t, s) => ({ x: 0.35 * Math.sin(t * Math.PI), legAmp: 1, legPhase: s * 18, squash: 0.03 * wave(s, 9) })),
  clip("nibbleSeed", "play", 3.4, (t, s) => ({ seed: bell(Math.min(1, t * 1.15)), standUp: 0.4 * bell(t), armL: 0.6 * bell(t), armR: 0.6 * bell(t), nose: Math.abs(wave(s, 5)) * bell(t), cheek: 0.3 * bell(t) })),
  clip("storeSeed", "play", 2.8, (t) => ({ seed: 1 - Math.min(1, t * 1.6), cheek: Math.min(1, t * 1.8) * (1 - pulse(t, 1, 0.3)), armL: 0.5 * bell(t) })),
  clip("hamsterNap", "sleep", 6, (t, s) => ({ sleep: bell(Math.min(1, t * 1.1)), eyeOpen: 0, zzz: bell(t), squash: 0.03 * wave(s, 0.35) })),
  clip("excitedWiggle", "celebrate", 1.8, (t, s) => ({ roll: 0.2 * wave(s, 4) * bell(t), bodyY: 0.08 * hops(t, 3), cheek: bell(t), smile: 1, sparkle: 0.5 * bell(t) })),
  clip("tinyScurry", "celebrate", 1.8, (t, s) => ({ x: 0.3 * Math.sin(t * Math.PI * 2), legAmp: 1, legPhase: s * 20, smile: 1, sparkle: 0.5 * bell(t) })),
  clip("playfulSpin", "celebrate", 1.8, (t) => ({ spin: Math.PI * 2 * t, bodyY: 0.1 * hops(t, 2), smile: 1, sparkle: bell(t) })),

  // ---- Gojo ---------------------------------------------------------------------
  clip("adjustBlindfold", "idle", 2.2, (t) => ({ armR: 1.25 * bell(t), headPitch: -0.1 * bell(t) })),
  clip("confidentTilt", "idle", 2, (t) => ({ headRoll: 0.28 * bell(t), smile: 0.8 * bell(t), lean: -0.06 * bell(t) })),
  clip("orbHint", "interact", 2.6, (t) => ({ armL: 0.9 * bell(t), orb: bell(t) })),
  clip("smirk", "interact", 1.6, (t) => ({ smile: 1, headRoll: 0.2 * bell(t), headYaw: -0.15 * bell(t) })),
  clip("hollowPurple", "celebrate", 3, (t) => ({ armL: 1.35 * bell(t), armR: 0.35 * bell(t), orb: bell(t), sparkle: pulse(t, 0.7, 0.3), smile: 1, lean: -0.08 * bell(t) })),

  // ---- Yuji -----------------------------------------------------------------------
  clip("bounceFeet", "idle", 2, (t) => ({ bodyY: 0.05 * hops(t, 4), armL: 0.25, armR: 0.25 })),
  clip("shadowbox", "play", 2.4, (t) => ({ armL: 1.2 * pulse(t, 0.2, 0.1) + 1.2 * pulse(t, 0.6, 0.1), armR: 1.2 * pulse(t, 0.4, 0.1) + 1.2 * pulse(t, 0.8, 0.1), roll: 0.08 * Math.sin(t * Math.PI * 4), bodyY: 0.03 * hops(t, 4) })),
  clip("armStretch", "idle", 2.4, (t) => ({ armL: 1.4 * bell(t), armR: 1.4 * bell(t), headPitch: -0.15 * bell(t), eyeOpen: 1 - 0.6 * bell(t) })),
  clip("fistPump", "celebrate", 1.8, (t) => ({ armR: 1.5 * bell(t), bodyY: 0.18 * pulse(t, 0.5, 0.3), smile: 1, sparkle: 0.6 * bell(t) })),

  // ---- Ichigo -----------------------------------------------------------------------
  clip("stanceShift", "idle", 2.2, (t) => ({ roll: -0.1 * bell(t), x: -0.05 * bell(t), lean: 0.05 * bell(t) })),
  clip("adjustRobe", "idle", 2, (t) => ({ armL: 0.6 * bell(t), armR: 0.6 * bell(t), headPitch: 0.15 * bell(t) })),
  clip("lookHorizon", "lookAround", 3, (t) => ({ headYaw: 0.6 * bell(t), headPitch: -0.12 * bell(t), facing: 0.3 * bell(t) })),
  clip("swordPose", "interact", 2.8, (t) => ({ sword: bell(t), armR: 1.2 * bell(t), lean: 0.1 * bell(t) })),
  clip("swordFlourish", "celebrate", 2.4, (t) => ({ sword: bell(Math.min(1, t * 1.3)), armR: 1.5 * bell(t), spin: Math.PI * 2 * pulse(t, 0.5, 0.35), sparkle: bell(t) * 0.7 })),

  // ---- Helly R. ------------------------------------------------------------------------
  clip("suspicious", "lookAround", 3.2, (t) => ({ headYaw: 0.45 * (t < 0.5 ? bell(t * 2) : -bell((t - 0.5) * 2)), eyeOpen: 0.6, smile: -0.3 })),
  clip("fidget", "idle", 1.8, (_t, s) => ({ armL: 0.2 + 0.1 * wave(s, 3), armR: 0.2 - 0.1 * wave(s, 3), roll: 0.03 * wave(s, 2) })),
  clip("adjustClothes", "idle", 2, (t) => ({ armL: 0.7 * bell(t), armR: 0.7 * bell(t), headPitch: 0.2 * bell(t) })),
  clip("glance", "interact", 1.6, (t) => ({ headYaw: -0.3 * bell(t), headPitch: -0.1 * bell(t), eyeOpen: 0.8 })),
  clip("restrainedCheer", "celebrate", 2, (t) => ({ armR: 0.8 * pulse(t, 0.5, 0.35), smile: 0.6, sparkle: 0.35 * bell(t), headRoll: 0.1 * bell(t) })),
].map((c) => [c.id, c]));

export function getClip(id: string): ActionClip {
  const c = CLIPS[id];
  if (!c) throw new Error(`Unknown avatar clip: ${id}`);
  return c;
}
