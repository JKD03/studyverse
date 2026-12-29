import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { GLTF } from "three/addons/loaders/GLTFLoader.js";
import { anatomy, limb } from "./anatomy";
import {
  blink,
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
  type Point,
} from "./rig";

export const prints = [
  { at: 3.51, x: 0.288, y: 0.45, angle: 0.34, size: 0.95, slip: 0.11 },
  { at: 4.83, x: 0.69, y: 0.345, angle: -0.26, size: 1.11, slip: 0.18 },
  { at: 5.69, x: 0.386, y: 0.259, angle: 0.13, size: 0.93, slip: 0.057 },
  { at: 7.07, x: 0.713, y: 0.565, angle: -0.53, size: 1.04, slip: 0.22 },
  { at: 7.97, x: 0.312, y: 0.63, angle: 0.5, size: 0.85, slip: 0.09 },
];
export function pawTarget(hit: (typeof prints)[number], width: number, height: number) {
  return { x: (hit.x - 0.5) * Math.min(width, 11), y: (0.5 - hit.y) * Math.min(height, 8.5) };
}
export const shots = [
  { at: 2.48, x: 0.32, y: 0.26 },
  { at: 3.42, x: 0.74, y: 0.42 },
  { at: 4.27, x: 0.24, y: 0.59 },
  { at: 5.25, x: 0.58, y: 0.32 },
];

function face(parent: T.Group, texture: T.Texture, rabbit: boolean, model: GLTF) {
  const { head, spine, breathe } = anatomy(parent, model, texture, rabbit ? 0.138 : 0.092, 0.84);
  const fur = coat(texture);
  const nose = group(head, [0, -0.204, 1.217]);
  oval(nose, material(rabbit ? "#b5726c" : "#b5605a", 0.38), [0, 0, 0], [0.153, 0.088, 0.079], 0.56);
  line(head, "#502922", 0.013, [0, -0.206, 1.252], [0, -0.311, 1.211], [0, -0.432, 1.211]);
  const ears = sides.map((side) => {
    const ear = group(head, [side * (rabbit ? 0.489 : 0.738), 0.536, -0.15]);
    const h = rabbit ? 1.216 : 0.594;
    const outer = oval(ear, fur, [0, h * 0.82, 0], [rabbit ? 0.328 : 0.427, h, 0.205], rabbit ? 0.16 : -0.655);
    const stroke = fuzz(outer, texture, 4900, 0.11);
    const inside = oval(
      ear,
      material("#df9687", 0.85),
      [0, h * 0.886, 0.171],
      [rabbit ? 0.225 : 0.305, h * 0.804, 0.115],
      rabbit ? 0.087 : -0.67,
    );
    const pos = inside.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) - 0.264 * Math.exp(-(pos.getX(i) ** 2) * 6));
    inside.geometry.computeVertexNormals();
    const gaze = eye(
      head,
      [side * 0.508, 0.097, 0.827],
      rabbit ? 0.246 : 0.264,
      rabbit ? "#995531" : "#90af49",
      rabbit ? 0.752 : 0.476,
      rabbit ? "#b09074" : "#9b582a",
    );
    oval(nose, "#682d2b", [side * 0.082, -0.011, 0.059], [0.035, 0.019, 0.012]).rotation.z = 0.48 * side;
    line(
      head,
      "#49251c",
      0.016,
      [0, -0.429, 1.211],
      [side * 0.11, -0.512, 1.165],
      [side * 0.255, -0.522, 1.154],
      [side * 0.365, -0.465, 1.154],
    );
    const whiskers = group(head, [side * 0.317, -0.27, 1.224]);
    for (let i = 0; i < 6; i++) {
      const dy = i * 0.041;
      line(
        whiskers,
        i % 2 ? "#fff4d9" : "#ffe2c8",
        0.0053,
        [0, -dy, 0],
        [side * 0.52, 0.05 - dy * 1.39, 0.07],
        [side * (1.12 + 0.18 * Math.sin(i * 1.4)), 0.165 - dy * 2.63, 0.025],
      );
      oval(whiskers, "#a78869", [side * (0.055 * (i % 3)), -dy, 0.003], [0.017, 0.013, 0.011]);
    }
    return { side, ear, stroke, gaze, whiskers };
  });
  const offset = Math.random() * 0.26;
  return (t: number, x: number, y: number, joy: number, kick = 0, tilt = 0, lean = 0, headX = x, headY = y) => {
    breathe(t);
    const open = blink(t, 1.76 + offset, 2.82, 4.39 + offset, 6.36, 8.66 + offset);
    const twitch = Math.sin(t * 23) * (0.5 + 0.5 * Math.sin(t * 5));
    nose.position.y = -0.204 + twitch * (rabbit ? 0.028 : 0.014);
    spine.rotation.z = -lean * 0.113 + 0.024 * Math.sin(t * 2.48);
    spine.rotation.x = -kick * 0.084;
    head.rotation.set(
      -headY * 0.155 + 0.026 * Math.sin(t * 2.8) - kick * 0.18,
      headX * 0.316,
      tilt + 0.037 * Math.sin(t * 3.12) + 0.095 * joy,
    );
    for (const { side, ear, stroke, gaze, whiskers } of ears) {
      stroke(t);
      const flick =
        pulse(t, 2.34 + side * 0.14, 0.173) +
        pulse(t, 5.49 + side * 0.18, 0.122) +
        pulse(t, 8.63 + side * 0.13, 0.182);
      gaze(open * (1 - 0.36 * joy), x * 1.48 + 0.22 * Math.sin(t * 5), y);
      ear.rotation.set(
        0.119 * Math.sin(3 * t + side) + kick * 0.49,
        0.27 * side + 0.175 * flick,
        -side *
          ((rabbit ? 0.24 : 0.352) +
            0.079 * Math.sin(t * 2.36 + side) +
            joy * 0.274 +
            0.253 * flick +
            kick * (0.44 + 0.087 * side)),
      );
      whiskers.rotation.z = side * (0.069 * twitch + 0.15 * joy + 0.114 * kick - 0.17 * tilt);
      whiskers.rotation.y = side * (0.07 * Math.sin(4 * t + side) - x * 0.072);
    }
  };
}

export function kitten(texture: T.Texture, model: GLTF): Actor {
  const root = group(),
    cat = group(root);
  const fur = coat(texture);
  const look = face(cat, texture, false, model);
  const ground = shadow(root, 4.84);
  const tail = limb(cat, fur, [0.13, 0.227, 0.234, 0.199, 0.193, 0.173, 0.014]);
  for (const side of sides) {
    oval(cat, fur, [side * 0.658, -2.653, -0.126], [0.535, 0.672, 0.56]);
    oval(cat, fur, [side * 0.638, -3.104, 0.244], [0.43, 0.338, 0.571]);
    for (let i = -1; i <= 1; i++)
      oval(cat, "#efc187", [side * 0.638 + i * 0.18, -3.164, 0.664], [0.162, 0.202, 0.239]);
  }
  const paws = sides.map((side) => {
    const paw = group(root);
    const arm = limb(root, fur, [0.139, 0.308, 0.333, 0.303, 0.247, 0.261, 0.266, 0.22, 0.03]);
    const hand = oval(paw, fur, [0, -0.02, 0], [0.491, 0.462, 0.33], 0.128);
    const stroke = fuzz(hand, texture, 6200, 0.084);
    const leather = material("#a15c54", 0.47);
    leather.bumpMap = texture;
    leather.bumpScale = 0.004;
    const palm = oval(paw, leather, [0, -0.103, 0.343], [0.262, 0.191, 0.079], -0.327);
    const toes = Array.from({ length: 4 }, (_, i) => {
      const digit = group(paw);
      const dx = (i - 1.5) * 0.249;
      const toe = oval(digit, fur, [0, 0, 0], [0.183, 0.211, 0.245]);
      const hair = fuzz(toe, texture, 590, 0.068);
      const pad = oval(digit, leather, [0, 0, 0.256], [0.105, 0.139, 0.052]);
      return { digit, dx, pad, hair };
    });
    return { side, paw, arm, palm, toes, stroke };
  });
  // Eye saccades lead the head. The torso counterbalances the reaching shoulder.
  const glances = [
    [0, 0, 0.55],
    [1.19, -0.74, 0.34],
    [1.84, 0.83, 0.58],
    [2.54, -0.72, 0.11],
    ...prints.map((p) => [p.at - 0.45, (p.x - 0.5) * 3.24, (0.5 - p.y) * 2.9]),
    [8.42, 0.71, 0.23],
    [8.83, -0.73, 0.48],
    [9.25, 0.04, -0.52],
  ];
  function track(t: number, axis: number, duration: number) {
    let value = glances[0][axis];
    for (const [i, target] of glances.entries())
      if (i) value = mix(value, target[axis], smooth(t, target[0], target[0] + duration));
    return value;
  }
  return {
    root,
    update({ t, width, height, lookX, lookY }) {
      const edge = -height / 2;
      const peek = smooth(t, 0.06, 1.32),
        rise = smooth(t, 1.32, 2.81),
        exit = smooth(t, 9.14, 10.21);
      let lean = 0,
        lift = 0;
      for (const p of prints) {
        const w = pulse(t, p.at - 0.049, 0.756);
        lean += w * (p.x - 0.5) * 3;
        lift += w * (0.16 + (0.64 - p.y) * 1.71);
      }
      cat.position.set(
        -0.565 + 0.58 * rise + 0.279 * lean + 0.112 * Math.sin(t * 1.86),
        mix(mix(edge - 2.11, edge + 0.287, peek), -0.962, rise) +
          lift +
          0.034 * Math.sin(t * 2.96) +
          exit * (edge - 1.85),
        0,
      );
      ground.position.set(cat.position.x, cat.position.y - 3.38, -2);
      tail.sweep(
        [0.41, -2.81, -0.61],
        [1.39, -2.68, -0.36],
        [1.74 + 0.265 * Math.sin(t * 3), -1.47 + 0.17 * Math.sin(2 * t), -0.78],
      );
      const x = track(t, 1, 0.096) * 0.59 + track(t - 0.078, 1, 0.38) * 0.41 + lookX * 0.63;
      const y = track(t, 2, 0.26) + lookY * 0.62;
      const tilt = 0.21 * pulse(t, 2.234, 0.7) - 0.266 * pulse(t, 8.85, 0.624) + 0.125 * (1 - rise);
      look(
        t,
        x,
        y,
        pulse(t, 8.67, 0.52),
        0,
        tilt,
        lean,
        track(t - 0.141, 1, 0.458) + lookX * 0.41,
        track(t - 0.153, 2, 0.414) + lookY * 0.39,
      );
      for (const { side, paw, arm, palm, toes, stroke } of paws) {
        stroke(t);
        const p = prints.find((hit, i) => side === (i % 2 ? 1 : -1) && Math.abs(hit.at - t) < 0.86);
        const age = t - (p?.at ?? 0);
        const reach = p ? smooth(age, -0.732, 0) - smooth(age, 0.176, 0.771) : 0;
        const press = p ? smooth(age, -0.024, 0.083) - smooth(age, 0.174, 0.269) : 0;
        const point = p ? pawTarget(p, width, height) : { x: 0, y: 0 };
        const shoulder: Point = [
          cat.position.x + side * 0.562 + lean * 0.119,
          cat.position.y - 1.272 + reach * 0.268,
          0.08,
        ];
        const arc = 4 * reach * (1 - reach);
        const slip = p ? p.slip * smooth(age, 0.02, 0.176) : 0;
        paw.position.set(
          mix(shoulder[0] + side * 0.126, point.x, reach) + side * 0.203 * arc,
          mix(shoulder[1] - 0.81 + 0.095 * Math.sin(t * 3 + side), point.y - slip, reach) + arc * 0.292,
          0.921 + reach * 1.27 - press * 0.091,
        );
        paw.rotation.set(
          (1 - reach) * (-2.39 + 0.143 * Math.sin(t * 3 + side)) + 0.21 * arc,
          0.36 * side * (1 - reach),
          mix(-side * 0.205, p?.angle ?? 0, reach),
        );
        const scale = mix(0.788, (p?.size ?? 1) * 1.452, reach);
        paw.scale.set(scale * (1 + 0.092 * press), scale * (1 + 0.062 * press), scale * (1 - 0.41 * press));
        palm.scale.z = 0.079 - 0.043 * press;
        for (const { dx, digit, pad, hair } of toes) {
          hair(t);
          digit.position.set(
            dx * (1 + 0.122 * press),
            0.441 - dx * dx * 1.02 + 0.061 * press,
            0.014 + press * 0.043,
          );
          digit.rotation.z = -dx * (0.51 + 0.37 * press);
          pad.scale.set(0.105 + 0.016 * press, 0.139 + 0.018 * press, 0.052 - 0.032 * press);
        }
        arm.ik(
          shoulder,
          [paw.position.x, paw.position.y - 0.141, paw.position.z - 0.149],
          [side * 0.58, -1, -0.448],
          1.16,
          1.5,
        );
      }
    },
  };
}
function carrot(parent: T.Group, texture: T.Texture) {
  const root = group(parent);
  const flesh = material("#ed6916", 0.544);
  flesh.bumpMap = texture;
  flesh.bumpScale = 0.022;
  const carrot = oval(root, flesh, [0, 0, 0], [0.223, 0.89, 0.223], 0.8);
  const vertices = carrot.geometry.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const y = vertices.getY(i);
    const radius = 1 + 0.018 * Math.sin(19 * y + vertices.getX(i) * 0.71);
    vertices.setXYZ(i, vertices.getX(i) * radius + 0.173 * y * y, y, vertices.getZ(i) * radius);
  }
  carrot.geometry.computeVertexNormals();
  // Broken growth marks follow the skin rather than forming hard rings.
  const crease = material("#bc4e13");
  for (let i = 0; i < 19; i++) {
    const y = 0.69 - i * 0.071;
    const radius = 0.223 * Math.sqrt(1 - (y / 0.89) ** 2) * (1 + (0.8 * y) / 0.89);
    const arc = new T.TorusGeometry(radius, 0.0042, 5, 12, 0.28 + 0.071 * (i % 7));
    const ridge = mesh(root, arc, crease, [0.038 * y * y, y, 0]);
    ridge.rotation.set(Math.PI / 2 + 0.081 * Math.sin(i), 0, i * 2.38);
  }
  for (let i = -2; i <= 2; i++) {
    const stalk = group(root, [i * 0.023, 0.804, 0]);
    stalk.rotation.z = -0.312 * i;
    stalk.rotation.x = 0.28 * Math.sin(i * 2);
    const leaf = material(i % 2 ? "#49802a" : "#729b31");
    oval(stalk, leaf, [0, 0.328, 0], [0.021, 0.371, 0.027]);
    for (const side of sides)
      for (let j = 0; j < 4; j++) {
        const blade = oval(
          stalk,
          leaf,
          [0.046 * side, 0.293 + 0.11 * j, 0],
          [0.049, 0.154 - j * 0.011, 0.023],
          -0.45,
        );
        blade.rotation.z = -side * (0.563 - j * 0.082);
      }
  }
  // Bake all static leaves and growth marks into one draw per surface.
  // Exclude the parent launcher's transform from the baked geometry.
  root.removeFromParent();
  root.updateMatrixWorld(true);
  const batches = new Map<T.Material, T.BufferGeometry[]>();
  root.traverse((child) => {
    if (!(child instanceof T.Mesh)) return;
    const batch = batches.get(child.material) ?? [];
    batch.push(child.geometry.applyMatrix4(child.matrixWorld));
    batches.set(child.material, batch);
  });
  root.clear();
  parent.add(root);
  for (const [surface, geometries] of batches) {
    mesh(root, mergeGeometries(geometries), surface, [0, 0, 0]);
    for (const g of geometries) g.dispose();
  }
  return root;
}

export function rabbit(texture: T.Texture, model: GLTF): Actor {
  const root = group();
  const body = group(root);
  const look = face(body, texture, true, model);
  const fur = coat(texture);
  const tuft = oval(body, fur, [0.954, -2.35, -0.63], [0.419, 0.394, 0.394]);
  const fluff = fuzz(tuft, texture, 5300, 0.191);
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
  const load = carrot(launcher, texture);
  load.position.z = 1.37;
  load.rotation.x = -Math.PI / 2;
  const arms = sides.map((side) => oval(body, fur, [side * 0.65, -1.53, 0.89], [0.33, 0.55, 0.37]));
  const forearms = sides.map(() => limb(body, fur, [0.044, 0.264, 0.246, 0.229, 0.246, 0.165, 0.04]));
  const shot = carrot(root, texture);
  const trail = Array.from({ length: 5 }, () => {
    const vapor = material("#ff943c");
    vapor.transparent = true;
    vapor.depthWrite = false;
    const ghost = group(root);
    oval(ghost, vapor, [0, 0, 0], [0.223, 0.89, 0.223], 0.8);
    return { ghost, vapor };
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
      const bounce = clamp((t - 5.45) / 0.673) % 1;
      const hop = joy * (4 * bounce * (1 - bounce) + 0.67 * pulse(t, 6.54, 0.318));
      const squash = pulse(t, 6.153, 0.14) + pulse(t, 5.431, 0.141);
      fluff(t);
      const since = time + 0.53;
      const recoil = since > 0 ? Math.sin(since * 21) * Math.exp(-since * 8) * 1.52 : 0;
      const spring = shots.reduce((a, p) => {
        const age = t - p.at + 0.483;
        return a + (age < 0 ? 0 : 1.32 * Math.sin(17 * age) * Math.exp(-age * 5.8));
      }, 0);
      body.scale.set(1 + 0.061 * squash, 1 - 0.072 * squash, 1);
      body.rotation.z = -0.048 * recoil + 0.152 * joy * Math.sin(7 * t);
      const appear = smooth(t, 0, 1.13) - smooth(t, 6.85, 7.61);
      body.position.set(
        0.35 * Math.sin(2 * t),
        mix(-height / 2 - 3.4, -0.41, appear) + 0.64 * hop - 0.22 * squash - 0.096 * recoil,
        0,
      );
      ground.position.set(body.position.x, body.position.y - 3.19 - 0.64 * hop, -2);
      ground.scale.setScalar(1 - hop * 0.36);
      for (const foot of feet) foot.rotation.x = hop * 0.67;
      const glance = Math.tanh(aimX * 0.245) * (1 - smooth(time, 0.03, 0.217)) * smooth(time, -0.821, -0.561);
      look(t, lookX * 0.58 + glance, lookY * 0.54 + 0.1, joy, spring + 0.46 * hop);
      const aim = smooth(time, -0.78, -0.53) * (1 - smooth(time, 0.013, 0.216));
      launcher.rotation.set(
        -0.21 - 0.15 * Math.min(2, aimY) * aim + 0.7 * joy - 0.236 * recoil,
        0.125 * Math.max(-4, Math.min(4, aimX)) * aim,
        -joy * 0.55,
      );
      launcher.position.z = 0.76 - 0.48 * recoil;
      launcher.position.y = -1.37 - 0.12 * recoil - 5.28 * joy;
      launcher.visible = joy < 0.981;
      load.visible = time < -0.53 && !joy;
      arms.forEach((arm, i) => {
        arm.position.set(
          (i ? 1 : -1) * (0.67 + 0.64 * joy) + 0.31 * (1 - joy),
          -1.47 + joy * (1.34 + hop * 0.36),
          1.01 - 0.319 * recoil,
        );
        arm.rotation.z = (i ? -1 : 1) * (0.87 - 0.49 * joy + 0.264 * hop);
        const side = i ? 1 : -1;
        forearms[i].ik(
          [side * 0.581, -1.19, -0.06],
          arm.position.toArray(),
          [side * 0.88, -1, -0.33],
          0.77,
          0.821,
        );
      });
      const muzzle = launcher.localToWorld(new T.Vector3(0, 0, 1.44));
      shot.visible = time >= -0.53 && time < 0.082;
      function fly(obj: T.Object3D, p: number) {
        const u = p / (1.94 - 0.94 * p);
        const index = shots.indexOf(hit);
        const impact = Math.max(0, time);
        obj.position.set(
          mix(muzzle.x, aimX, u),
          mix(muzzle.y, aimY, u) + (3.98 + index * 0.41) * p * (1 - p) - impact * impact * 27,
          3.2 + p * 3.5,
        );
        obj.rotation.set(
          -1.47 + (1.11 + 0.19 * index) * p,
          2.6 * p + 0.27 * index * p,
          Math.sign(aimX) * Math.PI * p * (1.487 + 0.284 * index),
        );
        const scale = 0.73 + 1.42 * u;
        const crush = smooth(time, 0, 0.082);
        obj.scale.set(scale * (1 + crush * 0.38), scale * (1 - crush * 0.86), scale * (1 - crush * 0.84));
      }
      fly(shot, progress);
      trail.forEach(({ ghost, vapor }, i) => {
        ghost.visible = shot.visible && time < 0;
        fly(ghost, clamp(progress - 0.014 * (i + 1)));
        vapor.opacity = (0.12 - i * 0.02) * smooth(progress, 0, 0.14);
      });
    },
  };
}
