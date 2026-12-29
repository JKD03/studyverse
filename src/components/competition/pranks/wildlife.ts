import * as T from "three";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { anatomy, limb } from "./anatomy";
import {
  blink,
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

export function mallard(fur: T.Texture, model: GLTF): Actor {
  const root = group();
  const bird = group(root);
  const down = coat(fur, "#d8d2bd");
  const { head: neck, breathe } = anatomy(bird, model, fur, 0, 0.49);
  const slate = coat(fur, "#635949");
  const beak = group(neck, [1.28, 0.26, 0]);
  oval(beak, "#df8416", [0.33, -0.08, 0], [0.46, 0.075, 0.235]);
  oval(beak, "#ffba25", [0.334, 0.014, 0], [0.48, 0.114, 0.251]);
  oval(beak, "#4a3425", [0.777, -0.008, 0], [0.065, 0.052, 0.14]);
  const wings = sides.map((side) => {
    oval(beak, "#754313", [0.246, 0.088, side * 0.143], [0.06, 0.024, 0.032]);
    const gaze = eye(neck, [1.115, 0.416, 0.402 * side], 0.088, "#74401b", 0.82);
    const wing = group(bird, [0.31, 0.18, 0.31 * side]);
    const wrist = group(wing, [-0.17, 0, 1.06 * side]);
    oval(wing, slate, [-0.31, 0, 0.52 * side], [0.691, 0.177, 0.924]);
    const fan = [];
    for (let i = 0; i < 11; i++) {
      const feather = group(wrist, [0.29 - i * 0.082, 0, 0.18 * side]);
      fan.push(feather);
      const length = 1.75 - i * 0.046;
      oval(
        feather,
        coat(fur, i % 2 ? "#534d4a" : "#625b51", 0.54),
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
    oval(bird, "#dd751e", [-1.252, -0.227, side * 0.239], [0.474, 0.052, 0.135]).rotation.z = 0.077;
    oval(bird, slate, [-1.514, 0.121, 0.157 * side], [0.59, 0.112, 0.222]).rotation.z = -0.21;
    return { wing, wrist, side, gaze, fan };
  });
  const drop = group(root);
  const sludge = material("#704123", 0.26);
  sludge.bumpMap = fur;
  sludge.bumpScale = 0.048;
  oval(drop, sludge, [0, 0, 0], [0.42, 0.45, 0.44], 0.15);
  oval(drop, sludge, [-0.14, 0.23, 0], [0.27, 0.28, 0.27]);
  oval(drop, sludge, [0.17, -0.167, 0.13], [0.269, 0.222, 0.283]);
  return {
    root,
    update({ t, width, height }) {
      const p = clamp(t / 5.78);
      breathe(t);
      const glide = pulse(t, 2.66, 0.812) + 0.73 * pulse(t, 4.39, 0.471);
      const wingPhase = t * 17.42 + Math.sin(3 * t) * 0.73 - 0.59 * Math.cos(5.36 * t);
      const x = mix(-width / 2 - 3.3, width / 2 + 3.3, p);
      const y =
        height * (0.241 + 0.111 * smooth(t, 3.39, 4.7)) + 0.24 * Math.cos(t * 2.4) + 0.067 * Math.sin(wingPhase);
      bird.position.set(x, y, 0);
      bird.rotation.set(
        -0.316 + 0.21 * Math.sin(t * 2) + 0.051 * Math.sin(wingPhase - 0.7),
        -0.23 + 0.24 * Math.sin(t * 1.25),
        0.07 * Math.cos(t * 3) - 0.084 * glide,
      );
      bird.scale.setScalar(0.73 + 0.23 * Math.sin(p * Math.PI));
      neck.rotation.z = 0.076 * Math.sin(wingPhase - 0.55) - 0.32 * pulse(t, 2.7, 0.62);
      beak.rotation.z = -0.115 * pulse(t, 2.74, 0.3);
      for (const { side, wing, wrist, gaze, fan } of wings) {
        const strength = 1 - 0.82 * glide;
        const beat = wingPhase - side * 0.038;
        wing.rotation.x = -side * (0.082 + 1.02 * Math.sin(beat) * strength);
        wing.rotation.z = -0.19 * Math.cos(beat) * strength;
        wrist.rotation.x = side * (0.071 + 0.65 * Math.cos(beat - 0.27) * strength);
        wrist.rotation.y = -side * (0.096 + 0.291 * Math.max(0, Math.cos(beat)) * strength);
        fan.forEach((feather, i) => {
          const lag = beat - 0.43 - i * 0.048;
          feather.rotation.set(
            side * 0.149 * Math.cos(lag) * strength,
            -side * (0.056 + i * (0.068 + 0.009 * Math.sin(lag) * strength)),
            0.071 * Math.sin(lag),
          );
        });
        gaze(blink(t, 2.59, 3.98));
      }
      const fall = clamp((t - 2.92) / (splatAt - 2.92));
      drop.visible = t >= 2.92 && t < splatAt;
      drop.position.set(mix(-0.87, 0, fall), mix(height * 0.241 - 0.326, 0, fall * fall), 1 + fall * 5);
      drop.rotation.z = -fall * 3.34;
      drop.rotation.x = 0.84 * fall;
      drop.scale.setScalar(0.32 + fall * fall * 2.45);
    },
  };
}

export function pondFrog(texture: T.Texture, model: GLTF): Actor {
  const root = group();
  const frog = group(root);
  const ground = shadow(root, 4.1);
  const green = coat(texture, "#99e273", 0.3);
  const body = group(frog);
  const { head, breathe } = anatomy(body, model, texture, 0, 0.235);
  line(
    head,
    "#4d441e",
    0.018,
    [-0.88, -0.088, 0.647],
    [-0.53, -0.174, 0.864],
    [0, -0.194, 0.96],
    [0.53, -0.174, 0.864],
    [0.88, -0.088, 0.647],
  );
  const limbs = sides.map((side) => {
    const gaze = eye(head, [side * 0.716, 0.482, 0.451], 0.342, "#eba832", 0.73, "#679328");
    oval(head, "#3a5624", [side * 0.17, 0.035, 0.858], [0.047, 0.029, 0.021]);
    const hind = limb(frog, green, [0.01, 0.374, 0.416, 0.366, 0.252, 0.197, 0.14, 0.065]);
    const fore = limb(frog, green, [0.014, 0.197, 0.184, 0.149, 0.131, 0.074]);
    const hands = [true, false].map((front) => {
      const hand = group(frog);
      oval(hand, green, [0, -0.047, 0.038], [0.162, 0.14, 0.137]);
      for (let i = -1; i <= 1; i++) {
        const tip: Point = [i * 0.29, -0.31, 0.3];
        line(hand, green, 0.058, [0, 0, 0], [i * 0.185, -0.15, 0.12], tip);
        oval(hand, "#ee942f", tip, [0.123, 0.092, 0.124]);
      }
      hand.scale.setScalar(front ? 0.97 : 0.81);
      return hand;
    });
    return { side, gaze, hind, fore, hands };
  });
  return {
    root,
    update({ t, width, height, lookX, lookY }) {
      // Flight follows parabolas. The feet trail the hips until the last third of each jump.
      breathe(t);
      const stops = [-0.68, -0.245, 0.221, -0.08, 0];
      const times = [0, 0.93, 1.96, 3.08, splashAt];
      const index = Math.min(3, times.filter((time) => time <= t).length - 1);
      const phase = clamp((t - times[index]) / (times[index + 1] - times[index]));
      const prep = index === 3 ? 0.37 : 0.246;
      const p = clamp((phase - prep) / (1 - prep));
      const arc = 4 * p * (1 - p);
      const final = index === 3;
      const launch = final ? p : 0;
      const squeeze = (final ? 0.283 : 0.173) * pulse(phase, prep * 0.62, prep * 0.61);
      const extend = smooth(p, 0, 0.194) * (1 - smooth(p, 0.58, final ? 1.61 : 0.99));
      const scale = final ? 0.771 + launch ** 3 * 2.63 : 0.601 + (0.17 * (index + p)) / 3;
      const x = mix(stops[index], stops[index + 1], p) * width;
      const floor = -height * 0.313;
      frog.visible = t < splashAt + 0.084;
      ground.visible = t < splashAt;
      ground.position.set(x, floor - 0.88, -1.5);
      ground.scale.setScalar(1 - arc * 0.62);
      frog.position.set(x, floor * (1 - launch) + arc * height * (final ? 0.258 : 0.284) - squeeze, launch * 3);
      frog.scale.set(scale * (1 + squeeze * 0.41), scale * (1 - squeeze * 0.63), scale);
      head.scale.set(1 - squeeze * 0.31, 1 + squeeze * 0.578, 1);
      frog.rotation.z = arc * (index === 1 ? -0.176 : 0.16);
      body.rotation.y = 0.165 * Math.sin(t * 3) + lookX * 0.14;
      head.rotation.x = 0.1 + arc * 0.23;
      for (const { side, gaze, hind, fore, hands } of limbs) {
        gaze(blink(t, 1.02, 2.07, 3.18), lookX, lookY);
        const knee: Point = [
          side * (1.27 + 0.61 * squeeze - 0.164 * extend),
          -0.134 - extend * 1.047 + squeeze * 0.65,
          -0.12,
        ];
        const foot: Point = [side * (1.059 + extend * 0.521), -0.811 - extend * 1.61, -0.54];
        const palm: Point = [
          side * (0.71 + arc * 0.61 + launch * 0.385),
          -0.79 + arc * 0.58 + launch * 0.96,
          1.01 + launch * 0.411,
        ];
        hind.sweep([side * 0.462, -0.367, -0.19], knee, foot, 0.19 * squeeze);
        fore.ik([side * 0.593, 0.02, 0.391], palm, [side, -0.58, -0.39], 0.671, 0.747);
        hands[0].position.set(...palm);
        hands[0].rotation.z = side * (0.35 + launch * 1.86);
        hands[1].position.set(...foot);
      }
    },
  };
}

export function tortoise(skin: T.Texture, shell: T.Texture, model: GLTF): Actor {
  const root = group();
  const turtle = group(root);
  const floor = shadow(turtle, 4.68);
  floor.position.y = -1.66;
  const olive = coat(skin, "#b3ac81", 0.59);
  const carapace = coat(shell, "#ffc591", 0.42);
  oval(turtle, carapace, [0, -0.16, -0.32], [1.48, 1.51, 0.884]);
  // Raised scutes around the perimeter, each with a darker growth ring.
  for (let i = 0; i < 22; i++) {
    const a = (i * Math.PI) / 11;
    const scale = oval(
      turtle,
      carapace,
      [1.34 * Math.sin(a), -0.16 + 1.381 * Math.cos(a), -0.189],
      [0.212, 0.157, 0.31],
      -0.41,
    );
    scale.rotation.z = -a;
  }
  carapace.roughness = 0.36;
  const rim = mesh(turtle, new T.TorusGeometry(1.328, 0.109, 12, 52), carapace, [0, -0.176, 0.022]);
  rim.scale.y = 1.04;
  // Trace the seams of the paired belly plates directly over the curved plastron.
  const plastron = material("#d6a560", 0.47);
  plastron.map = shell;
  plastron.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      "diffuseColor.rgb*=.76+texture2D(map,vMapUv).rrr*.48;",
    );
  };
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
  const { head, breathe } = anatomy(turtle, model, skin, 0, 0.584);
  line(
    head,
    "#402815",
    0.022,
    [-0.468, -0.298, 0.822],
    [-0.31, -0.261, 0.963],
    [0, -0.237, 1.03],
    [0.316, -0.26, 0.96],
    [0.486, -0.322, 0.789],
  );
  const folds = Array.from({ length: 3 }, (_, i) =>
    line(
      head,
      "#827134",
      0.016,
      [-0.381, -0.416 - i * 0.094, 0.289],
      [0, -0.533 - i * 0.078, 0.488],
      [0.381, -0.416 - i * 0.094, 0.289],
    ),
  );
  const limbs = sides.map((side) => {
    const gaze = eye(head, [side * 0.434, 0.135, 0.719], 0.247, "#c28432", 0.634, "#7e803c");
    oval(head, "#453321", [side * 0.131, -0.073, 1.018], [0.043, 0.032, 0.027]);
    const arm = limb(turtle, olive, [0.03, 0.234, 0.228, 0.199, 0.198, 0.174, 0.166, 0.139, 0.035]);
    const palm = group(turtle);
    oval(palm, olive, [0, 0, 0], [0.178, 0.428, 0.294]);
    const leg = group(turtle, [side * 0.755, -1.057, 0.206]);
    oval(leg, olive, [0, -0.166, 0.09], [0.354, 0.483, 0.456]);
    for (let i = -1; i <= 1; i++) {
      oval(palm, olive, [0, 0.289, i * 0.17], [0.121, 0.219, 0.105]);
      oval(palm, "#ad925e", [0, 0.47, i * 0.17], [0.059, 0.115, 0.062], -0.32);
      oval(leg, "#c4ad76", [i * 0.159, -0.42, 0.448], [0.083, 0.096, 0.139]);
    }
    return { side, gaze, leg, palm, arm };
  });
  return {
    root,
    update({ t, width, lookX, lookY }) {
      breathe(t);
      const enter = smooth(t, 0, 2.15),
        exit = smooth(t, 7.32, 9.66);
      const step = t * 8.61,
        walk = 1 - smooth(t, 1.39, 2.18) + smooth(t, 7.23, 7.87);
      const clap = Math.max(
        ...claps.map((at) => (t < at ? smooth(t, at - 0.614, at) ** 2 : 1 - smooth(t, at + 0.122, at + 0.693))),
      );
      const windup = Math.max(...claps.map((at) => pulse(t, at - 0.506, 0.34)));
      const shock = claps.reduce(
        (sum, at) => sum + (t > at ? Math.sin(22 * (t - at)) * Math.exp(-7 * (t - at)) : 0),
        0,
      );
      const lift = smooth(t, 1.78, 2.44) - smooth(t, 6.04, 6.62);
      const shake = pulse(t, 6.88, 0.836);
      turtle.position.set((enter + exit - 1) * (width / 2 + 2.32), -0.68 + 0.081 * Math.sin(step) ** 2 * walk, 0);
      turtle.rotation.y = 1.14 * (1 - smooth(t, 1.27, 2.28) + smooth(t, 7.16, 8.14));
      floor.rotation.y = -turtle.rotation.y;
      floor.position.set(1.7 * Math.sin(turtle.rotation.y), -1.66, -1.7 * Math.cos(turtle.rotation.y));
      turtle.rotation.z = 0.077 * Math.sin(step) * walk;
      const extension = 0.256 * lift - 0.122 * clap - 0.102 * shock + 0.039 * Math.sin(t * 3.14);
      head.position.y = 0.71 + extension;
      head.position.z = 0.228 + 0.14 * lift - 0.074 * shock;
      folds.forEach((fold, i) => (fold.position.y = -extension * (0.36 + i * 0.18)));
      head.rotation.y = 0.56 * Math.sin((t - 6.39) * 10.61) * shake + lookX * 0.174;
      head.rotation.z = -0.144 + clap * 0.116 + 0.077 * Math.sin(t * 2);
      head.rotation.x = 0.101 * clap - 0.08 * lookY;
      for (const { side, gaze, leg, palm, arm } of limbs) {
        const stride = side * Math.sin(step) * walk;
        leg.rotation.x = stride * 0.613;
        leg.position.z = 0.206 + side * Math.cos(step) * 0.332 * walk;
        leg.position.y = -1.057 + Math.max(0, stride) * 0.218;
        gaze(
          blink(t, 2.14, 4.97, 6.65, 8.01) * (1 - 0.53 * lift - 0.127 * shake),
          lookX + 0.27 * shake,
          lookY - 0.22 * clap,
        );
        const hand: Point = [
          side * mix(1.36, 1.04 + 0.17 * windup - 0.887 * clap - 0.028 * shock, lift),
          -0.91 + lift * 1.132 + 0.126 * windup - 0.076 * shock,
          0.582 + lift * 0.926 + stride * 0.26,
        ];

        palm.position.set(...hand);
        palm.rotation.z = side * (-0.586 * (1 - clap) * lift + Math.PI * (1 - lift));
        arm.ik([side * 0.906, 0.393, 0.162], hand, [side * 0.48, -1, 0.14], 0.975, 0.922);
      }
    },
  };
}
