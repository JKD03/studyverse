import { getClip } from "./actions";
import { REST_POSE, type ActionClip, type AvatarEvent, type AvatarState, type BehaviorConfig, type Pose, type Spot } from "./types";

export type AvatarMode = "idle" | "study" | "rest";

export interface ControllerOptions {
  /** True inside the study corner (walks between furniture); false on a pedestal (short in-place steps). */
  room: boolean;
  reducedMotion: boolean;
  rng?: () => number;
  onSay?: (line: string) => void;
  onState?: (state: AvatarState) => void;
}

const ROOM_SPOTS: Record<Spot, { x: number; z: number }> = {
  home: { x: 0.15, z: 0.2 }, desk: { x: -0.95, z: -0.2 }, rest: { x: 1.05, z: 0.15 }, center: { x: 0.1, z: 0.55 }, snack: { x: 0.55, z: 0.5 },
};
const PEDESTAL_SPOTS: Record<Spot, { x: number; z: number }> = {
  home: { x: 0, z: 0 }, desk: { x: -0.32, z: 0 }, rest: { x: 0.32, z: 0 }, center: { x: 0, z: 0.12 }, snack: { x: 0.24, z: 0.06 },
};

/** Channels that are written directly instead of being smoothed (phases and whole turns). */
const DIRECT: (keyof Pose)[] = ["legPhase", "spin", "x", "z"];
const KEYS = Object.keys(REST_POSE) as (keyof Pose)[];

/** Exponential smoothing that behaves the same at any frame rate. */
export const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt));

const smooth = (t: number) => t * t * (3 - 2 * t);

interface Running { clip: ActionClip; start: number }

/**
 * Behaviour state machine for one avatar. Pure TypeScript: the 3D scene calls update(dt)
 * every frame and reads `pose`; UI code calls trigger()/setMode() on real app events.
 */
export class AvatarController {
  readonly pose: Pose = { ...REST_POSE };
  state: AvatarState = "idle";
  mode: AvatarMode = "idle";

  private time = 0;
  private current: Running | null = null;
  private queue: string[] = [];
  private hold: ActionClip | null = null;
  private nextIdleAt: number;
  private lastIdle = "";
  private blinkAt: number;
  private pos: { x: number; z: number };
  private facing = 0;
  private lastSayAt = -99;
  private lastLine = "";
  private lastHoverAt = -99;
  private clickIndex = 0;
  private readonly rng: () => number;
  private readonly spots: Record<Spot, { x: number; z: number }>;

  constructor(readonly behavior: BehaviorConfig, private opts: ControllerOptions) {
    this.rng = opts.rng ?? Math.random;
    this.spots = opts.room ? ROOM_SPOTS : PEDESTAL_SPOTS;
    this.pos = { ...this.spots.home };
    this.pose.x = this.pos.x;
    this.pose.z = this.pos.z;
    this.nextIdleAt = 1.5 + this.rng() * 2;
    this.blinkAt = 2 + this.rng() * 3;
  }

  /** Attach UI callbacks after construction. */
  setCallbacks(cb: Pick<ControllerOptions, "onSay" | "onState">) {
    this.opts.onSay = cb.onSay;
    this.opts.onState = cb.onState;
  }

  get busy() {
    return this.current !== null || this.queue.length > 0;
  }

  // ------------------------------------------------------------------ events
  trigger(event: AvatarEvent) {
    const b = this.behavior;
    switch (event.type) {
      case "click": {
        if (this.mode === "rest") this.setMode("idle");
        const pool = b.reactions.click;
        this.interrupt([pool[this.clickIndex++ % pool.length]]);
        this.say(b.lines.click, true);
        break;
      }
      case "hover":
        if (!this.current && this.mode === "idle" && this.time - this.lastHoverAt > 8) {
          this.lastHoverAt = this.time;
          this.interrupt([b.reactions.hover]);
        }
        break;
      case "xp":
      case "problemSolved":
        this.interrupt([b.reactions.xp]);
        this.say(b.lines.xp);
        break;
      case "achievement":
      case "challenge":
        this.interrupt([b.celebrate]);
        this.say(b.lines.xp);
        break;
      case "streak":
        this.interrupt([b.reactions.streak]);
        this.say(b.lines.streak);
        break;
      case "levelUp":
        this.interrupt(this.opts.room ? ["walkCenter", b.levelUp] : [b.levelUp]);
        this.say(b.lines.levelUp);
        break;
      case "studyStart":
        this.setMode("study");
        this.say(b.lines.study);
        break;
      case "studyEnd":
        this.setMode("idle");
        this.queue.push(b.reactions.studyEnd);
        this.say(b.lines.studyEnd);
        break;
      case "inactive":
        this.setMode("rest");
        break;
      case "active":
        if (this.mode === "rest") this.setMode("idle");
        break;
    }
  }

  /** Plays clips right away (e.g. from the avatar's action menu); walks are allowed in the sequence. */
  perform(ids: string[]) {
    if (this.mode === "rest") this.setMode("idle");
    this.interrupt(ids);
  }

  setMode(mode: AvatarMode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.current = null;
    if (mode === "study") {
      this.hold = null;
      this.queue = this.opts.room ? ["walkDesk", "study"] : ["study"];
    } else if (mode === "rest") {
      this.hold = null;
      this.queue = this.opts.room ? ["walkRest", "sleep"] : ["sleep"];
    } else {
      this.hold = null;
      this.queue = this.atHome() ? ["lookAround"] : ["walkHome"];
    }
    this.setState(this.mode === "study" ? "study" : this.mode === "rest" ? "sleep" : "returnToIdle");
  }

  /** Reactions replace an idle clip immediately; a walk in progress finishes first. */
  private interrupt(ids: string[]) {
    const walking = this.current?.clip.walkTo !== undefined;
    if (walking) {
      this.queue = [...ids, ...this.queue];
    } else {
      this.current = null;
      this.queue = [...ids, ...(this.mode === "study" && !this.hold ? [] : this.queue)];
    }
    this.nextIdleAt = this.time + this.behavior.idleInterval[0];
  }

  private say(lines: string[], force = false) {
    if (!lines.length || (!force && this.time - this.lastSayAt < (this.behavior.speechCooldown ?? 6))) return;
    const options = lines.length > 1 ? lines.filter((l) => l !== this.lastLine) : lines;
    const line = options[Math.floor(this.rng() * options.length)];
    this.lastLine = line;
    this.lastSayAt = this.time;
    this.opts.onSay?.(line);
  }

  // ------------------------------------------------------------------ frame
  update(dtRaw: number) {
    const dt = Math.min(Math.max(dtRaw, 0), 0.1);
    this.time += dt;

    if (!this.current) this.startNext();

    const target: Pose = { ...REST_POSE, x: this.pos.x, z: this.pos.z, facing: this.facing };

    if (!this.opts.reducedMotion) {
      target.squash += 0.012 * Math.sin(this.time * 2.1);
      target.headPitch += 0.02 * Math.sin(this.time * 0.9);
    }
    this.applyBlink(target);

    // Held poses (sitting at the desk, napping) sit underneath whatever plays on top.
    if (this.hold) this.add(target, this.hold.pose(0.5, this.time), 1);

    if (this.current) {
      const { clip, start } = this.current;
      const elapsed = this.time - start;
      if (clip.walkTo) {
        if (this.walk(clip.walkTo, dt, target)) this.finish();
      } else {
        const t = this.opts.reducedMotion ? 1 : Math.min(1, elapsed / clip.duration);
        const fade = clip.hold ? smooth(Math.min(1, t / 0.15)) : smooth(Math.min(1, t / 0.15, (1 - t) / 0.15 + 0.0001));
        this.add(target, clip.pose(t, elapsed), Math.max(0, Math.min(1, fade)));
        if (t >= 1) this.finish();
      }
    }

    // Smooth towards the target so state changes never pop.
    const lambda = this.opts.reducedMotion ? 60 : 9;
    for (const k of KEYS) {
      this.pose[k] = DIRECT.includes(k) ? target[k] : damp(this.pose[k], target[k], lambda, dt);
    }
  }

  private startNext() {
    if (this.queue.length) {
      this.begin(this.queue.shift()!);
      return;
    }
    if (this.opts.reducedMotion || this.time < this.nextIdleAt || this.mode === "rest") return;
    if (this.mode === "idle" && !this.atHome()) {
      this.begin("walkHome");
      return;
    }
    const pool = this.mode === "study" ? this.behavior.studyPool : this.behavior.idlePool;
    const choices = pool.filter((p) => p !== this.lastIdle);
    const pick = choices[Math.floor(this.rng() * choices.length)] ?? pool[0];
    this.lastIdle = pick;
    const [first, ...rest] = pick.split(">");
    this.queue.push(...rest);
    this.begin(first);
  }

  private begin(id: string) {
    const clip = getClip(id);
    this.current = { clip, start: this.time };
    if (clip.hold) this.hold = null;
    this.setState(clip.state);
  }

  private finish() {
    const done = this.current?.clip;
    this.current = null;
    if (done?.hold) this.hold = done;
    if (!this.queue.length) {
      const [lo, hi] = this.behavior.idleInterval;
      this.nextIdleAt = this.time + lo + this.rng() * (hi - lo);
      this.setState(this.hold ? this.hold.state : "idle");
    }
  }

  /** Moves towards a spot; returns true on arrival. Legs advance with distance, so feet don't slide. */
  private walk(spot: Spot, dt: number, target: Pose): boolean {
    const goal = this.spots[spot];
    const dx = goal.x - this.pos.x;
    const dz = goal.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.02 || this.opts.reducedMotion) {
      this.pos = { ...goal };
      this.facing = 0;
      target.x = goal.x;
      target.z = goal.z;
      target.facing = 0;
      return true;
    }
    const step = Math.min(dist, (this.behavior.speed * dt) / (this.opts.room ? 1 : 2.5));
    this.pos.x += (dx / dist) * step;
    this.pos.z += (dz / dist) * step;
    this.facing = Math.atan2(dx, dz);
    this.walkDistance += step;
    target.x = this.pos.x;
    target.z = this.pos.z;
    target.facing = this.facing;
    target.legAmp = 1;
    target.legPhase = this.walkDistance * 9;
    const gait = Math.abs(Math.sin(target.legPhase));
    switch (this.behavior.moveStyle) {
      case "hop": target.bodyY += 0.16 * gait; target.squash -= 0.05 * gait; break;
      case "bounce": target.bodyY += 0.06 * gait; break;
      case "scurry": target.bodyY += 0.02 * gait; target.lean += 0.12; break;
      case "lumber": target.roll += 0.06 * Math.sin(target.legPhase); break;
      case "trot": target.bodyY += 0.04 * gait; target.tail += 0.4 * Math.sin(target.legPhase * 2); break;
      case "pad": target.tail += 0.3 * Math.sin(target.legPhase); break;
      default: target.bodyY += 0.025 * gait;
    }
    return false;
  }
  private walkDistance = 0;

  private applyBlink(target: Pose) {
    if (this.time >= this.blinkAt) {
      const since = this.time - this.blinkAt;
      if (since < 0.16) target.eyeOpen = Math.min(target.eyeOpen, Math.abs(since - 0.08) / 0.08);
      else this.blinkAt = this.time + 2.5 + this.rng() * 3.5;
    }
  }

  private add(target: Pose, delta: Partial<Pose>, w: number) {
    for (const [k, v] of Object.entries(delta) as [keyof Pose, number][]) {
      if (k === "eyeOpen") target.eyeOpen = Math.min(target.eyeOpen, 1 + (v - 1) * w);
      else if (k === "spin" || k === "legPhase") target[k] += v;
      else target[k] += v * w;
    }
  }

  private atHome() {
    const h = this.spots.home;
    return Math.hypot(this.pos.x - h.x, this.pos.z - h.z) < 0.05;
  }

  private setState(s: AvatarState) {
    if (s !== this.state) {
      this.state = s;
      this.opts.onState?.(s);
    }
  }
}
