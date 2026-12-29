import * as T from "three";
import {
  blink,
  bone,
  clamp,
  coat,
  eye,
  group,
  line,
  material,
  mesh,
  mix,
  oval,
  pulse,
  shadow,
  sides,
  smooth,
  type Actor,
  type Point,
} from "./rig";

export const splatAt = 3.34;
export const splashAt = 4.35;
export const claps = [2.92, 4.34, 5.76];

export function mallard(fur: T.Texture): Actor {
  const root = group();
  const bird = group(root);
  const down = coat(fur, "#d8d2bd");
  const chest = coat(fur, "#924224");
  const emerald = coat(fur, "#147b60", 0.36);
  const slate = coat(fur, "#594f44");
  const body = oval(bird, down, [0, 0, 0], [0.57, 1.23, 0.59], 0.26);
  body.rotation.z = -Math.PI / 2;
  oval(bird, chest, [0.68, 0.048, 0], [0.69, 0.561, 0.56]);
  const neck = group(bird, [0.89, 0.18, 0]);
  oval(neck, chest, [0.19, 0.08, 0], [0.48, 0.371, 0.365]).rotation.z = 0.36;
  oval(neck, "#fffbea", [0.44, 0.135, 0], [0.16, 0.313, 0.339]).rotation.z = 0.31;
  oval(neck, emerald, [0.612, 0.22, 0], [0.35, 0.315, 0.32]).rotation.z = 0.38;
  oval(neck, emerald, [0.94, 0.323, 0], [0.52, 0.473, 0.47]);
  const beak = group(neck, [1.28, 0.26, 0]);
  oval(beak, "#df8416", [0.33, -0.08, 0], [0.46, 0.075, 0.235]);
  oval(beak, "#ffba25", [0.334, 0.014, 0], [0.48, 0.114, 0.251]);
  oval(beak, "#4a3425", [0.777, -0.008, 0], [0.065, 0.052, 0.14]);
  const wings = sides.map((side) => {
    oval(beak, "#754313", [0.246, 0.088, side * 0.143], [0.06, 0.024, 0.032]);
    const gaze = eye(neck, [1.089, 0.438, 0.429 * side], 0.088, "#74401b", 0.82);
    const wing = group(bird, [0.31, 0.18, 0.31 * side]);
    const wrist = group(wing, [-0.17, 0, 1.06 * side]);
    oval(wing, slate, [-0.31, 0, 0.52 * side], [0.691, 0.177, 0.924]);
    for (let i = 0; i < 11; i++) {
      const feather = group(wrist, [0.29 - i * 0.082, 0, 0.18 * side]);
      feather.rotation.y = -side * (0.11 + 0.079 * i);
      const length = 1.75 - i * 0.046;
      oval(
        feather,
        i % 2 ? "#373331" : "#46413f",
        [0, 0, (side * length) / 2],
        [0.138, 0.058, length / 2],
      ).rotation.y = -side * 0.05;
      line(
        feather,
        "#75695a",
        0.008,
        [0, 0.045, 0],
        [0, 0.053, side * length * 0.57],
        [-0.077, 0.03, side * length * 0.94],
      );
    }
    for (let i = 0; i < 9; i++) {
      const z = side * (0.39 + 0.106 * i);
      oval(wing, down, [-0.72, 0.008, z], [0.529, 0.068, 0.102]);
      oval(wing, "#364687", [-0.647, 0.056, z], [0.409, 0.074, 0.098]);
      oval(wing, slate, [-0.39, 0.102, z], [0.39, 0.095, 0.126]);
    }
    oval(bird, "#dd751e", [-0.945, -0.19, side * 0.195], [0.474, 0.052, 0.135]).rotation.z = 0.077;
    oval(bird, slate, [-1.13, 0.14, 0.13 * side], [0.59, 0.112, 0.222]).rotation.z = -0.21;
    return { wing, wrist, side, gaze };
  });
  const drop = group(root);
  const sludge = material("#704123", 0.27);
  oval(drop, sludge, [0, 0, 0], [0.42, 0.45, 0.44], 0.15);
  oval(drop, sludge, [-0.14, 0.23, 0], [0.27, 0.28, 0.27]);
  oval(drop, sludge, [0.17, -0.167, 0.13], [0.269, 0.222, 0.283]);
  return {
    root,
    update({ t, width, height }) {
      const p = clamp(t / 5.78);
      const wingPhase = t * 16.8 + Math.sin(3 * t) * 0.48;
      const x = mix(-width / 2 - 3.3, width / 2 + 3.3, p);
      const y =
        height * (0.283 + 0.058 * smooth(t, 3.39, 4.7)) + 0.24 * Math.cos(t * 2.4) + 0.067 * Math.sin(wingPhase);
      bird.position.set(x, y, 0);
      bird.rotation.set(-0.26 + 0.15 * Math.sin(t * 2), -0.23 + 0.18 * Math.sin(t), 0.05 * Math.cos(t * 3));
      bird.scale.setScalar(0.73 + 0.23 * Math.sin(p * Math.PI));
      neck.rotation.z = 0.076 * Math.sin(wingPhase - 0.55) - 0.32 * pulse(t, 2.7, 0.62);
      beak.rotation.z = -0.115 * pulse(t, 2.74, 0.3);
      for (const { side, wing, wrist, gaze } of wings) {
        wing.rotation.x = -side * (0.19 + 1.14 * Math.sin(wingPhase));
        wrist.rotation.x = side * (0.24 + 0.56 * Math.cos(wingPhase));
        wrist.rotation.y = -side * (0.14 + 0.29 * Math.cos(wingPhase));
        gaze(blink(t, 2.59, 3.98));
      }
      const fall = clamp((t - 2.92) / (splatAt - 2.92));
      drop.visible = t >= 2.92 && t < splatAt;
      drop.position.set(mix(-0.87, 0, fall), mix(height * 0.283 - 0.46, 0, fall * fall), 1 + fall * 5);
      drop.rotation.z = -fall * 4;
      drop.scale.setScalar(0.32 + fall * fall * 2.45);
    },
  };
}

export function pondFrog(texture: T.Texture): Actor {
  const root = group();
  const frog = group(root);
  const ground = shadow(root, 4.1);
  const green = coat(texture, "#99e273", 0.3);
  const belly = material("#e9e5a2", 0.36);
  const body = group(frog);
  oval(body, green, [0, -0.15, 0], [1.005, 0.94, 0.77], -0.13);
  oval(body, belly, [0, -0.28, 0.362], [0.855, 0.79, 0.55]);
  const head = group(body, [0, 0.511, 0.169]);
  oval(head, green, [0, 0, 0], [1.21, 0.679, 0.853], -0.21);
  oval(head, belly, [0, -0.269, 0.322], [1.077, 0.398, 0.649]);
  line(
    head,
    "#44322b",
    0.021,
    [-0.989, -0.105, 0.548],
    [-0.662, -0.236, 0.846],
    [0, -0.274, 0.972],
    [0.662, -0.236, 0.846],
    [0.989, -0.105, 0.548],
  );
  const limbs = sides.map((side) => {
    oval(head, green, [side * 0.703, 0.41, 0.116], [0.47, 0.55, 0.467]);
    const gaze = eye(head, [side * 0.704, 0.494, 0.418], 0.35, "#df991e", 0.76);
    oval(head, "#395626", [side * 0.184, 0.045, 0.855], [0.047, 0.033, 0.019]);
    const thigh = oval(frog, green, [0, 0, 0], [0.493, 0.77, 0.45]);
    const shin = oval(frog, green, [0, 0, 0], [0.24, 0.5, 0.229]);
    const fore = oval(frog, green, [0, 0, 0], [0.177, 0.5, 0.186]);
    const hands = [true, false].map((front) => {
      const hand = group(frog);
      for (let i = -1; i <= 1; i++) {
        const tip: Point = [i * 0.29, -0.31, 0.3];
        line(hand, green, 0.058, [0, 0, 0], [i * 0.185, -0.15, 0.12], tip);
        oval(hand, "#ee942f", tip, [0.123, 0.092, 0.124]);
      }
      hand.scale.setScalar(front ? 0.97 : 0.81);
      return hand;
    });
    return { side, gaze, thigh, shin, fore, hands };
  });
  return {
    root,
    update({ t, width, height, lookX, lookY }) {
      // Flight follows parabolas. The feet trail the hips until the last third of each jump.
      const stops = [-0.68, -0.245, 0.221, -0.08, 0];
      const times = [0, 0.93, 1.96, 3.08, splashAt];
      const index = Math.min(3, times.filter((time) => time <= t).length - 1);
      const phase = clamp((t - times[index]) / (times[index + 1] - times[index]));
      const p = clamp((phase - 0.21) / 0.79);
      const arc = 4 * p * (1 - p);
      const final = index === 3;
      const launch = final ? p : 0;
      const squeeze = 0.23 * pulse(phase, 0.116, 0.123);
      const scale = final ? 0.771 + launch ** 3 * 2.63 : 0.601 + (0.17 * (index + p)) / 3;
      const x = mix(stops[index], stops[index + 1], p) * width;
      const floor = -height * 0.313;
      frog.visible = t < splashAt + 0.084;
      ground.visible = t < splashAt;
      ground.position.set(x, floor - 0.88, -1.5);
      ground.scale.setScalar(1 - arc * 0.62);
      frog.position.set(x, floor * (1 - launch) + arc * height * (final ? 0.39 : 0.284) - squeeze, launch * 3);
      frog.scale.set(scale * (1 + squeeze), scale * (1 - squeeze), scale);
      frog.rotation.z = arc * (index === 1 ? -0.176 : 0.16);
      body.rotation.y = 0.23 * Math.sin(t * 3) + lookX * 0.19;
      head.rotation.x = 0.1 + arc * 0.23;
      for (const { side, gaze, thigh, shin, fore, hands } of limbs) {
        gaze(blink(t, 1.02, 2.07, 3.18), lookX, lookY);
        const knee: Point = [side * (1.15 + arc * 0.11), -0.246 - arc * 0.84, -0.12];
        const foot: Point = [side * (1.226 + arc * 0.43), -0.86 - arc * 0.94, -0.44];
        const palm: Point = [
          side * (0.71 + arc * 0.61 + launch * 0.385),
          -0.79 + arc * 0.58 + launch * 0.96,
          1.01 + launch * 0.411,
        ];
        bone(thigh, [side * 0.574, -0.37, -0.16], knee, 0.197);
        bone(shin, knee, foot);
        bone(fore, [side * 0.639, 0.09, 0.44], palm, 0.097);
        hands[0].position.set(...palm);
        hands[0].rotation.z = side * (0.35 + launch * 1.86);
        hands[1].position.set(...foot);
      }
    },
  };
}

export function tortoise(skin: T.Texture, shell: T.Texture): Actor {
  const root = group();
  const turtle = group(root);
  const floor = shadow(turtle, 4.68);
  floor.position.y = -1.66;
  const olive = coat(skin, "#b3ac81", 0.59);
  const carapace = coat(shell, "#ffc591", 0.42);
  oval(turtle, carapace, [0, -0.16, -0.32], [1.48, 1.51, 0.884]);
  const rim = mesh(turtle, new T.TorusGeometry(1.328, 0.109, 12, 52), carapace, [0, -0.176, 0.022]);
  rim.scale.y = 1.04;
  // Trace the seams of the paired belly plates directly over the curved plastron.
  const plastron = material("#e9b86c", 0.53);
  plastron.bumpMap = shell;
  plastron.bumpScale = 0.018;
  oval(turtle, plastron, [0, -0.199, 0.064], [1.15, 1.276, 0.64]);
  const seam = material("#986338");
  const surface = (u: number, v: number): Point => [
    1.15 * u,
    1.276 * v - 0.199,
    0.064 + 0.64 * Math.sqrt(Math.max(0, 1 - u * u - v * v)),
  ];
  line(turtle, seam, 0.014, ...Array.from({ length: 15 }, (_, i) => surface(0, (i - 7) * 0.139)));
  for (const v of [-0.7, -0.36, 0.075, 0.477, 0.747]) {
    for (const side of sides) {
      const points = Array.from({ length: 9 }, (_, i) => {
        const p = i / 8;
        const latitude = v + 0.051 * Math.sin(4.2 * p);
        return surface(side * p * 0.975 * Math.sqrt(1 - latitude ** 2), latitude);
      });
      line(turtle, seam, 0.014, ...points);
    }
  }
  oval(turtle, olive, [0, 0.945, 0.536], [0.487, 0.737, 0.429]);
  const head = group(turtle, [0, 1.32, 0.718]);
  oval(head, olive, [0, 0, 0], [0.95, 0.787, 0.842], -0.148);
  oval(head, "#c2b561", [0, -0.291, 0.479], [0.811, 0.426, 0.487]);
  line(head, "#4d3420", 0.024, [-0.486, -0.417, 0.871], [0, -0.364, 0.968], [0.52, -0.403, 0.856]);
  const limbs = sides.map((side) => {
    const gaze = eye(head, [side * 0.42, 0.134, 0.722], 0.252, "#af7d35", 0.685);
    const lid = oval(head, olive, [side * 0.421, 0.33, 0.866], [0.324, 0.162, 0.159]);
    oval(head, "#51451c", [side * 0.127, -0.164, 0.951], [0.043, 0.037, 0.021]);
    const elbow = oval(turtle, olive, [0, 0, 0], [0.236, 0.6, 0.242]);
    const forearm = oval(turtle, olive, [0, 0, 0], [0.228, 0.61, 0.218]);
    const palm = group(turtle);
    oval(palm, olive, [0, 0, 0], [0.178, 0.428, 0.294]);
    const leg = group(turtle, [side * 0.755, -1.057, 0.206]);
    oval(leg, olive, [0, -0.166, 0.09], [0.354, 0.483, 0.456]);
    for (let i = -1; i <= 1; i++) {
      oval(palm, olive, [0, 0.289, i * 0.17], [0.121, 0.219, 0.105]);
      oval(palm, "#ad925e", [0, 0.47, i * 0.17], [0.059, 0.115, 0.062], -0.32);
      oval(leg, "#c4ad76", [i * 0.159, -0.42, 0.448], [0.083, 0.096, 0.139]);
    }
    return { side, gaze, lid, leg, palm, elbow, forearm };
  });
  return {
    root,
    update({ t, width, lookX, lookY }) {
      const enter = smooth(t, 0, 2.15),
        exit = smooth(t, 7.32, 9.66);
      const step = t * 7.65,
        walk = 1 - enter + exit;
      const clap = Math.max(
        ...claps.map((at) => (t < at ? smooth(t, at - 0.78, at) : 1 - smooth(t, at + 0.105, at + 0.69))),
      );
      const lift = smooth(t, 1.78, 2.44) - smooth(t, 6.04, 6.62);
      const shake = pulse(t, 6.88, 0.836);
      turtle.position.set((enter + exit - 1) * (width / 2 + 2.32), -0.68 + 0.081 * Math.sin(step) ** 2 * walk, 0);
      turtle.rotation.y = 1.14 * (1 - smooth(t, 1.27, 2.28) + smooth(t, 7.16, 8.14));
      floor.rotation.y = -turtle.rotation.y;
      floor.position.set(1.7 * Math.sin(turtle.rotation.y), -1.66, -1.7 * Math.cos(turtle.rotation.y));
      turtle.rotation.z = 0.077 * Math.sin(step) * walk;
      head.rotation.y = 0.4 * Math.sin(t * 11) * shake + lookX * 0.16;
      head.rotation.z = -0.144 + clap * 0.116 + 0.077 * Math.sin(t * 2);
      head.rotation.x = 0.101 * clap - 0.08 * lookY;
      for (const { side, gaze, lid, leg, palm, elbow, forearm } of limbs) {
        const stride = side * Math.sin(step) * walk;
        leg.rotation.x = stride * 0.59;
        leg.position.y = -1.057 + Math.max(0, stride) * 0.218;
        gaze(blink(t, 2.14, 4.97, 6.65, 8.01), lookX, lookY);
        lid.rotation.z = -side * 0.28 + 0.161 * shake;
        lid.position.y = 0.322 - 0.069 * lift - 0.043 * clap;
        const hand: Point = [
          side * mix(1.36, 1.04 - 0.911 * clap, lift),
          -0.91 + lift * 1.132,
          0.582 + lift * 0.926 + stride * 0.26,
        ];
        const joint: Point = [side * (1.244 - 0.37 * clap), -0.373, 0.452 + 0.39 * lift];
        palm.position.set(...hand);
        palm.rotation.z = side * (-0.586 * (1 - clap) * lift + Math.PI * (1 - lift));
        bone(elbow, [side * 0.924, 0.447, 0.06], joint, 0.132);
        bone(forearm, joint, hand, 0.148);
      }
    },
  };
}
