/** Animation states the controller can be in. */
export type AvatarState =
  | "idle" | "lookAround" | "walk" | "sit" | "sleep" | "play" | "interact"
  | "study" | "celebrate" | "levelUp" | "returnToIdle";

/**
 * Every animatable channel of a character. Rigs read whichever channels they have parts for,
 * so the same pose drives a bunny's ears and an elephant's trunk.
 */
export interface Pose {
  x: number; z: number; facing: number;
  bodyY: number; lean: number; roll: number; squash: number; spin: number;
  headYaw: number; headPitch: number; headRoll: number;
  earL: number; earR: number; earFlap: number;
  tail: number; tailCurl: number; trunk: number; nose: number; cheek: number;
  armL: number; armR: number; armSwing: number;
  legPhase: number; legAmp: number; sit: number; sleep: number; standUp: number;
  eyeOpen: number; smile: number;
  sparkle: number; orb: number; bubbles: number; sword: number; zzz: number; book: number; seed: number;
  /** Notebook + pencil, a lap laptop, a snack (carrot / cookie) and a floating toy to bat at. */
  write: number; laptop: number; snack: number; toy: number;
}

export const REST_POSE: Pose = {
  x: 0, z: 0, facing: 0, bodyY: 0, lean: 0, roll: 0, squash: 0, spin: 0,
  headYaw: 0, headPitch: 0, headRoll: 0, earL: 0, earR: 0, earFlap: 0,
  tail: 0, tailCurl: 0, trunk: 0, nose: 0, cheek: 0, armL: 0, armR: 0, armSwing: 0,
  legPhase: 0, legAmp: 0, sit: 0, sleep: 0, standUp: 0, eyeOpen: 1, smile: 0,
  sparkle: 0, orb: 0, bubbles: 0, sword: 0, zzz: 0, book: 0, seed: 0,
  write: 0, laptop: 0, snack: 0, toy: 0,
};

export type PoseDelta = Partial<Pose>;

/** Named places in the study corner. On a pedestal they collapse to short in-place steps. */
export type Spot = "home" | "desk" | "rest" | "center" | "snack";

export interface ActionClip {
  id: string;
  state: AvatarState;
  /** Seconds. Walks finish on arrival instead. */
  duration: number;
  /** Pose contribution at normalised time t ∈ [0, 1]; `time` is seconds since start for oscillations. */
  pose: (t: number, time: number) => PoseDelta;
  walkTo?: Spot;
  /** Hold the final pose after finishing (sitting at the desk, sleeping). */
  hold?: boolean;
}

export type AvatarEventType =
  | "click" | "hover" | "xp" | "problemSolved" | "achievement" | "levelUp" | "streak"
  | "studyStart" | "studyEnd" | "challenge" | "inactive" | "active";

export interface AvatarEvent {
  type: AvatarEventType;
  amount?: number;
  label?: string;
}

export type MoveStyle = "hop" | "pad" | "lumber" | "trot" | "scurry" | "stride" | "bounce" | "glide";

export interface BehaviorConfig {
  id: string;
  personality: string;
  moveStyle: MoveStyle;
  /** Seconds a walk covers one world unit in. */
  speed: number;
  /** Bounded random delay between idle actions, seconds. */
  idleInterval: [number, number];
  idlePool: string[];
  studyPool: string[];
  celebrate: string;
  levelUp: string;
  reactions: { click: string[]; hover: string; xp: string; streak: string; inactive: string; studyEnd: string };
  lines: { click: string[]; xp: string[]; streak: string[]; study: string[]; studyEnd: string[]; levelUp: string[]; welcome: string[] };
  /** Minimum seconds between speech bubbles (clicks always answer). */
  speechCooldown?: number;
  /** Off by default; no audio ships yet. */
  sounds: false;
}
