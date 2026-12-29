import * as T from "three";
import {
  blink,
  bone,
  clamp,
  coat,
  eye,
  fuzz,
  group,
  line,
  material,
  mesh,
  mix,
  oval,
  pulse,
  sides,
  smooth,
  type Actor,
  shadow,
} from "./rig";

export const prints = [
  { at: 2.25, x: 0.28, y: 0.48, angle: 0.32, size: 0.88 },
  { at: 3.15, x: 0.62, y: 0.34, angle: -0.25, size: 1.09 },
  { at: 4.12, x: 0.42, y: 0.23, angle: 0.15, size: 1.16 },
  { at: 5.08, x: 0.71, y: 0.56, angle: -0.53, size: 0.94 },
  { at: 6.03, x: 0.35, y: 0.63, angle: 0.52, size: 1.04 },
];
// Keep the pads and their imprints registered even on very tall or wide glass.
export function pawTarget(hit: (typeof prints)[number], width: number, height: number) {
  return { x: (hit.x - 0.5) * Math.min(width, 11), y: (0.5 - hit.y) * Math.min(height, 9) };
}
export const shots = [
  { at: 2.48, x: 0.32, y: 0.26 },
  { at: 3.42, x: 0.74, y: 0.42 },
  { at: 4.27, x: 0.24, y: 0.59 },
  { at: 5.25, x: 0.58, y: 0.32 },
];

function face(parent: T.Group, texture: T.Texture, rabbit: boolean) {
  const head = group(parent);
  const fur = coat(texture);
  const cream = rabbit ? "#fff6ec" : "#ffe8c8";
  const skull = oval(head, fur, [0, 0, 0], [1.26, 1.12, 1.04], -0.12);
  const brush = fuzz(skull, texture, 24000, rabbit ? 0.109 : 0.085);
  const ears = sides.map((side) => {
    const ear = group(head, [side * 0.68, 0.66, -0.08]);
    const height = rabbit ? 1.08 : 0.56;
    const outer = oval(
      ear,
      fur,
      [0, height * 0.78, 0],
      [rabbit ? 0.34 : 0.48, height, 0.24],
      rabbit ? 0.14 : -0.71,
    );
    const stroke = fuzz(outer, texture, 3500, 0.084);
    oval(
      ear,
      "#dc9392",
      [0, height * 0.83, 0.117],
      [rabbit ? 0.224 : 0.32, height * 0.81, 0.135],
      rabbit ? 0.12 : -0.77,
    );
    oval(ear, "#f5b9ac", [0, height * 0.69, 0.19], [0.12, height * 0.58, 0.07], -0.26);
    const gaze = eye(head, [side * 0.53, 0.08, 0.89], 0.268, rabbit ? "#854125" : "#77933a", rabbit ? 0.75 : 0.48);
    const cheek = oval(head, cream, [side * 0.254, -0.31, 0.93], [0.349, 0.267, 0.236]);
    line(head, "#563424", 0.022, [0, -0.34, 1.15], [side * 0.1, -0.5, 1.11], [side * 0.255, -0.515, 1.075]);
    for (let j = 0; j < 3; j++) {
      const dy = j * 0.094;
      line(
        head,
        "#f5e8ce",
        0.009,
        [side * 0.39, -0.235 - dy, 1.148],
        [side * 0.88, -0.182 - dy * 1.5, 1.21],
        [side * 1.68, -0.16 - dy * 2.6, 1.09],
      );
      oval(head, "#bc9278", [side * (0.31 + j * 0.04), -0.26 - dy * 0.63, 1.16], [0.016, 0.016, 0.015]);
    }
    if (!rabbit) {
      for (let j = 0; j < 3; j++) {
        const stripe = oval(
          head,
          "#90421d",
          [side * (0.12 + j * 0.2), 0.85 - j * 0.055, 0.611],
          [0.047, 0.225 - j * 0.038, 0.042],
          0.55,
        );
        stripe.rotation.set(-0.75, side * 0.29, -side * 0.28);
      }
    }
    return { ear, side, gaze, cheek, stroke };
  });
  oval(head, cream, [0, -0.52, 0.806], [0.42, 0.24, 0.234]);
  const nose = oval(head, material("#bb6463", 0.3), [0, -0.22, 1.165], [0.148, 0.096, 0.093], 0.5);
  if (rabbit)
    for (const side of sides) {
      oval(head, "#fffdf9", [side * 0.071, -0.612, 1.036], [0.068, 0.128, 0.044]);
    }
  return (t: number, x: number, y: number, joy: number) => {
    const open = blink(t, 0.91, 1.72, 3.64, 5.6, 6.72);
    brush(t);
    nose.position.y = -0.22 + Math.sin(t * 22) * 0.013;
    head.rotation.set(-y * 0.17 + Math.sin(t * 3) * 0.03, x * 0.29, Math.sin(t * 2.8) * 0.055 + joy * 0.16);
    for (const { ear, side, gaze, cheek, stroke } of ears) {
      stroke(t);
      gaze(open * (1 - 0.42 * joy), x, y);
      ear.rotation.z =
        -side *
        ((rabbit ? 0.27 : 0.47) +
          0.12 * Math.sin(t * 3 + side) +
          joy * 0.39 +
          0.27 * pulse(t, 1.52 + side * 0.09, 0.18));
      ear.rotation.x = 0.17 * Math.sin(t * 3.4 + side);
      cheek.position.y = -0.31 + 0.055 * joy;
    }
  };
}

export function kitten(texture: T.Texture): Actor {
  const root = group();
  const cat = group(root);
  const fur = coat(texture);
  const look = face(cat, texture, false);
  oval(cat, fur, [0, -2, -0.52], [1.39, 1.77, 1], -0.25);
  oval(cat, "#ffead6", [0, -1.83, 0.13], [0.79, 1.22, 0.46], 0.17);

  const ground = shadow(root, 4.8);
  for (const side of sides) {
    oval(cat, fur, [side * 0.78, -3.31, 0.05], [0.68, 0.54, 0.72]);
  }
  const paws = sides.map((side) => {
    const paw = group(root);
    const arm = oval(root, fur, [0, 0, 0], [0.374, 1, 0.35]);
    const forearm = oval(root, fur, [0, 0, 0], [0.342, 1, 0.336], 0.07);
    const hand = oval(paw, fur, [0, 0, 0], [0.51, 0.5, 0.29]);
    const stroke = fuzz(hand, texture, 3200, 0.07);
    const leather = material("#9a5650", 0.44);
    oval(paw, leather, [0, -0.083, 0.26], [0.273, 0.192, 0.091]);
    for (let i = 0; i < 4; i++) {
      const dx = (i - 1.5) * 0.25;
      const dy = 0.485 - dx * dx * 1.11;
      oval(paw, fur, [dx, dy, 0], [0.178, 0.23, 0.22]);
      oval(paw, leather, [dx, dy, 0.194], [0.1, 0.131, 0.058]);
    }
    return { side, paw, arm, forearm, stroke };
  });
  return {
    root,
    update({ t, width, height, lookX, lookY }) {
      const entry = smooth(t, 0, 1.28) - smooth(t, 6.55, 7.48);
      const lean = Math.sin(t * 1.86);
      const focus = prints.find((p) => Math.abs(t - p.at) < 0.51);
      const lift = focus ? pulse(t, focus.at, 0.51) : 0;
      const target = focus ? pawTarget(focus, width, height) : { x: 0, y: 0 };
      const leanX = mix(-0.86, 0.19, smooth(t, 1.38, 3.18)) + 0.47 * lean;
      cat.position.set(
        leanX + lift * (target.x - leanX) * 0.32,
        mix(-height / 2 - 2.2, -0.92, entry) + 0.09 * Math.sin(4 * t) + lift * (0.36 + 0.26 * target.y),
        0,
      );
      ground.position.set(cat.position.x, cat.position.y - 3.76, -2);

      cat.rotation.z = 0.38 * (1 - smooth(t, 0.81, 1.9)) - 0.11 * lean;
      const next = prints.find((hit) => hit.at > t - 0.18);
      const x = next ? (next.x - 0.5) * 3 : 0;
      look(t, x + 0.48 * Math.sin(t * 4.3) + lookX * 0.45, 0.37 + lookY * 0.6, pulse(t, 6.38, 0.5));
      for (const { side, paw, arm, forearm, stroke } of paws) {
        stroke(t);
        const hit = prints.find((p, i) => (i % 2 ? 1 : -1) === side && Math.abs(p.at - t) < 0.85);
        const age = t - (hit?.at ?? 0);
        const reach = hit ? smooth(age, -0.68, 0) - smooth(age, 0.16, 0.74) : 0;
        const press = hit ? pulse(age, 0.06, 0.16) : 0;
        const homeX = cat.position.x + side * 0.95;
        const homeY = cat.position.y - 1.29;
        const point = hit ? pawTarget(hit, width, height) : { x: homeX, y: homeY };
        paw.position.set(mix(homeX, point.x, reach), mix(homeY, point.y, reach), 0.91 + reach * 1.87);
        paw.rotation.set(
          -0.83 * (1 - reach),
          0.25 * side * (1 - reach),
          (hit?.angle ?? 0) * reach + side * 0.3 * (1 - reach),
        );
        const scale = mix(0.74, (hit?.size ?? 1) * 1.55, reach);
        paw.scale.set(scale * (1 + press * 0.14), scale * (1 + press * 0.06), scale * (1 - 0.44 * press));
        const elbow: [number, number, number] = [
          mix(homeX, paw.position.x, 0.43) + side * (0.16 + 0.29 * reach),
          mix(homeY - 0.89, paw.position.y - 0.48, reach * 0.48),
          0.53 + reach * 0.76,
        ];
        bone(arm, [homeX * 0.85 + 0.15 * cat.position.x, homeY - 0.24, -0.22], elbow, 0.29);
        bone(forearm, elbow, paw.position.toArray(), 0.27);
      }
    },
  };
}

function carrot(parent: T.Group) {
  const root = group(parent);
  const flesh = material("#ff7214", 0.48);
  oval(root, flesh, [0, 0, 0], [0.223, 0.89, 0.223], 0.8);
  for (let i = 0; i < 8; i++) {
    const y = 0.57 - i * 0.15;
    const radius = 0.222 * Math.sqrt(1 - (y / 0.89) ** 2) * (1 + (0.8 * y) / 0.89);
    mesh(root, new T.TorusGeometry(radius, 0.009, 5, 24), "#d94c0d", [0, y, 0]).rotation.x =
      Math.PI / 2 + 0.035 * i;
  }
  for (let i = -2; i <= 2; i++) {
    oval(root, i % 2 ? "#619432" : "#97b936", [i * 0.104, 1.09, 0], [0.087, 0.35, 0.05], 0.31).rotation.z =
      -i * 0.29;
  }
  return root;
}

export function rabbit(texture: T.Texture): Actor {
  const root = group();
  const body = group(root);
  const look = face(body, texture, true);
  const fur = coat(texture);
  oval(body, fur, [0, -1.82, -0.19], [1.02, 1.28, 0.86], -0.23);
  const ground = shadow(root, 4.54);
  const feet = sides.map((side) => {
    oval(body, fur, [side * 0.74, -2.41, -0.08], [0.53, 0.625, 0.67]);
    const foot = group(body, [side * 0.706, -2.918, 0.38]);
    oval(foot, fur, [0, 0, 0], [0.44, 0.318, 0.55]);
    for (let j = -1; j <= 1; j++) oval(foot, "#f5e3cf", [j * 0.193, -0.014, 0.41], [0.152, 0.178, 0.183]);
    return foot;
  });
  const launcher = group(body, [0.41, -1.37, 0.76]);
  const brass = material("#f4b646", 0.31, 0.54);
  const enamel = material("#1b6658", 0.31, 0.24);
  const tube = mesh(launcher, new T.CylinderGeometry(0.49, 0.37, 1.72, 40), enamel, [0, 0, 0.48]);
  tube.rotation.x = Math.PI / 2;
  for (const z of [0.05, 0.92, 1.35])
    mesh(launcher, new T.TorusGeometry(0.404 + 0.08 * z, 0.06, 12, 48), brass, [0, 0, z]);
  oval(launcher, "#161924", [0, 0, 1.356], [0.439, 0.439, 0.032]);
  const load = carrot(launcher);
  load.position.z = 1.37;
  load.rotation.x = -Math.PI / 2;
  const arms = sides.map((side) => oval(body, fur, [side * 0.65, -1.53, 0.89], [0.33, 0.55, 0.37]));
  const shot = carrot(root);
  const trail = Array.from({ length: 5 }, () => {
    const vapor = material("#ff943c");
    vapor.transparent = true;
    vapor.depthWrite = false;
    return oval(root, vapor, [0, 0, 0], [0.24, 0.88, 0.24], 0.8);
  });
  return {
    root,
    update({ t, width, height, lookX, lookY }) {
      const hit = shots.find((s) => s.at >= t - 0.23) ?? shots[shots.length - 1];
      const time = t - hit.at;
      const aimX = (hit.x - 0.5) * width,
        aimY = (0.5 - hit.y) * height;
      const progress = clamp((time + 0.53) / 0.53);
      const joy = smooth(t, 5.38, 5.75);
      const hop = joy * Math.abs(Math.sin((t - 5.4) * 6));
      const appear = smooth(t, 0, 1.13) - smooth(t, 6.85, 7.61);
      body.position.set(0.35 * Math.sin(2 * t), mix(-height / 2 - 3.4, -0.41, appear) + 0.64 * hop, 0);
      ground.position.set(body.position.x, body.position.y - 3.19 - 0.64 * hop, -2);
      ground.scale.setScalar(1 - hop * 0.36);
      for (const foot of feet) foot.rotation.x = hop * 0.67;
      look(t, lookX * 0.44 + Math.sign(aimX) * 0.36, lookY * 0.54 + 0.1, joy);
      const recoil = pulse(time, -0.45, 0.17);
      const aim = smooth(time, -0.74, -0.53);
      launcher.rotation.set(
        -0.21 - 0.15 * Math.min(2, aimY) * aim + 0.7 * joy,
        0.125 * Math.max(-4, Math.min(4, aimX)) * aim,
        -joy * 0.55,
      );
      launcher.position.z = 0.76 - 0.48 * recoil;
      launcher.position.y = -1.37 - 0.12 * recoil - 2.8 * joy;
      load.visible = time < -0.53 && !joy;
      arms.forEach((arm, i) => {
        arm.position.set(
          (i ? 1 : -1) * (0.67 + 0.47 * joy) + 0.31 * (1 - joy),
          -1.47 + joy * (1.34 + hop * 0.36),
          1.01,
        );
        arm.rotation.z = (i ? -1 : 1) * (0.87 + 0.41 * hop);
      });
      const muzzle = launcher.localToWorld(new T.Vector3(0, 0, 1.44));
      shot.visible = time >= -0.53 && time < 0.082;
      function fly(obj: T.Object3D, p: number) {
        const u = p * p * 0.54 + p * 0.46;
        obj.position.set(
          mix(muzzle.x, aimX, u),
          mix(muzzle.y, aimY, u) + 1.08 * Math.sin(p * Math.PI),
          3.2 + p * 3.5,
        );
        obj.rotation.set(-1.45 + 1.24 * p, 2.6 * p, Math.sign(aimX) * Math.PI * p * 1.66);
        const scale = 0.73 + 1.42 * u;
        const crush = smooth(time, 0, 0.082);
        obj.scale.set(scale * (1 - crush), scale * (1 + crush * 0.28), scale * (1 - crush));
      }
      fly(shot, progress);
      trail.forEach((ghost, i) => {
        ghost.visible = shot.visible && time < 0;
        fly(ghost, clamp(progress - 0.014 * (i + 1)));
        (ghost.material as T.Material).opacity = 0.135 - i * 0.023;
      });
    },
  };
}
