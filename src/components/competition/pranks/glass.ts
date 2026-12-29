import type { Prank } from "@/app/actions/pranks";
import { clamp, smooth } from "./rig";
import { pawTarget, prints, shots } from "./mammals";
import { splashAt, splatAt } from "./wildlife";

type Paint = CanvasRenderingContext2D;
type Hit = { at: number; x: number; y: number };
const circle = Math.PI * 2;
function ellipse(ctx: Paint, x: number, y: number, w: number, h: number, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, angle, 0, circle);
  ctx.fill();
}

function dab(ctx: Paint, x: number, y: number, radius: number, height: number, water: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius, height);
  const sphere = ctx.createRadialGradient(-0.25, -0.36, 0.08, 0, 0, 1);
  sphere.addColorStop(0, water ? "#ffffff88" : "#aa7a49");
  sphere.addColorStop(0.23, water ? "#c7f3ff33" : "#88532b");
  sphere.addColorStop(0.76, water ? "#4789ad4d" : "#61371c");
  sphere.addColorStop(0.94, water ? "#1c465792" : "#452119");
  sphere.addColorStop(1, water ? "#efffffcc" : "#46251d72");
  ctx.fillStyle = sphere;
  ellipse(ctx, 0, 0, 1, 1);
  ctx.fillStyle = water ? "#ffffffde" : "#ffe8bba6";
  ellipse(ctx, -0.32, -0.57, 0.28, 0.092, -0.5);
  ellipse(ctx, 0.512, 0.53, 0.177, 0.058, -0.64);
  ctx.restore();
}

function stamp(ctx: Paint, x: number, y: number, scale: number, angle: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-angle);
  ctx.scale(scale, scale);
  const pads = [
    [0, 0.145, 0.271, 0.192],
    [-0.14, 0.193, 0.145, 0.131],
    [0.14, 0.193, 0.145, 0.131],
    [0, 0.052, 0.162, 0.116],
  ];
  for (let i = 0; i < 4; i++) {
    const dx = (i - 1.5) * 0.25;
    pads.push([dx, -0.485 + dx * dx * 1.11, 0.112, 0.153]);
  }
  const mud = ctx.createLinearGradient(0, -0.6, 0.4, 0.4);
  mud.addColorStop(0, "#663d23ed");
  mud.addColorStop(0.55, "#986645ea");
  mud.addColorStop(1, "#52331cf0");
  for (const [u, v, w, h] of pads) {
    ctx.fillStyle = mud;
    ellipse(ctx, u, v, w, h, -u * 0.75);
    for (let i = 0; i < 184; i++) {
      const a = Math.random() * circle,
        r = Math.sqrt(Math.random()) * 1.21;
      ctx.fillStyle = i % 3 ? "#3e230d77" : "#dfbc8580";
      const size = 0.002 + Math.random() * 0.008;
      ellipse(ctx, u + w * r * Math.cos(a), v + h * r * Math.sin(a), size, size * 1.4);
    }
    ctx.fillStyle = "#ffe4ae69";
    ellipse(ctx, u - 0.35 * w, v - 0.68 * h, w * 0.35, 0.011, -0.34);
  }
  ctx.restore();
}

// An irregular sheet spreads from the contact point. High-frequency lobes break
// into satellite beads; the thicker bottom edge feeds the runs down the glass.
function splash(w: number, h: number, water: boolean) {
  const canvas = document.createElement("canvas");
  // Extra margin keeps the crest intact as it expands and runs down the screen.
  const scale = Math.min(1, 1320 / Math.max(w, h));
  canvas.width = Math.round(w * scale * 1.65);
  canvas.height = Math.round(h * scale * 1.65);
  const ctx = canvas.getContext("2d")!;
  ctx.scale(scale, scale);
  ctx.translate(w * 0.825, h * 0.825);
  const radius = Math.min(w, h);
  const path = new Path2D();
  // Round the tips and vary the reach of each liquid finger.
  const lobes = Array.from({ length: 39 }, (_, i) => ({
    angle: ((i + Math.random() * 0.47) * circle) / 39,
    spread: 0.007 + Math.random() * 0.036,
    length: 0.034 + Math.random() ** 2 * 0.34,
  }));
  for (let i = 0; i <= 1200; i++) {
    const a = (i / 1200) * circle;
    let r =
      0.924 +
      0.074 * Math.sin(7 * a) +
      0.052 * Math.sin(17 * a) +
      0.036 * Math.cos(a * 27) +
      0.011 * Math.cos(a * 53);
    for (const lobe of lobes) {
      const offset = Math.abs(a - lobe.angle);
      const d = Math.min(offset, circle - offset) / lobe.spread;
      r += lobe.length / (1 + d * d);
    }
    path.lineTo(0.557 * w * Math.cos(a) * r, 0.576 * h * Math.sin(a) * r);
  }
  path.closePath();
  const gradient = ctx.createRadialGradient(-w * 0.13, -h * 0.16, 0, 0, 0, Math.max(w, h) * 0.59);
  gradient.addColorStop(0, water ? "#95e2fa30" : "#8e5c35");
  gradient.addColorStop(0.68, water ? "#68c5f55e" : "#71421f");
  gradient.addColorStop(0.91, water ? "#386c995f" : "#53270f");
  gradient.addColorStop(1, water ? "#f3ffff9c" : "#713e20");
  ctx.fillStyle = gradient;
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  ctx.lineJoin = "round";
  ctx.strokeStyle = water ? "#1379a845" : "#2c140835";
  ctx.lineWidth = radius * 0.065;
  ctx.stroke(path);
  for (let i = 0; i < 330; i++) {
    const r = radius * (0.02 + Math.random() * 0.184);
    const x = (Math.random() - 0.5) * w,
      y = (Math.random() - 0.5) * h;
    const color = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tint = i % 2 ? (water ? "#f8ffff" : "#ffcc84") : water ? "#187598" : "#351306";
    color.addColorStop(0, tint + (water ? "33" : "3d"));
    color.addColorStop(1, tint + "00");
    ctx.fillStyle = color;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  for (let i = 0; i < 2100; i++) {
    const angle = Math.random() * circle;
    const r = Math.sqrt(Math.random()) * 0.6;
    const size = radius * (0.001 + 0.011 * Math.random() ** 3);
    ctx.fillStyle = i % 2 ? (water ? "#ffffff46" : "#ebbf7d27") : water ? "#11679029" : "#34190a2d";
    ellipse(ctx, Math.cos(angle) * w * r, Math.sin(angle) * h * r, size * (1 + r * 3), size * 0.5, angle);
  }
  for (let i = 0; i < 92; i++) {
    const a = Math.random() * circle;
    const r = Math.random() * 0.49;
    ctx.strokeStyle = water ? "#ffffff48" : "#ffdb822a";
    ctx.lineWidth = radius * (0.001 + 0.006 * Math.random());
    ctx.beginPath();
    ctx.ellipse(0, 0, r * w, r * h, 0, a, a + 0.16 * Math.random());
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = water ? "#f1ffffde" : "#c98954";
  ctx.lineWidth = radius * 0.005;
  ctx.stroke(path);
  ctx.strokeStyle = water ? "#256b9666" : "#45221093";
  ctx.lineWidth = radius * 0.002;
  ctx.stroke(path);
  return canvas;
}

function debris(hit: Hit, count: number) {
  return Array.from({ length: count }, () => {
    const a = Math.random() * circle;
    const speed = 0.31 + Math.random() * 1.28;
    return {
      hit,
      dx: Math.cos(a) * speed,
      dy: Math.sin(a) * speed,
      spin: Math.random() * 16 - 8,
      size: 0.002 + 0.018 * Math.random() ** 2,
      life: 0.24 + Math.random() * 0.69,
      delay: Math.random() * 0.052,
    };
  });
}

export function glass(kind: Prank, canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const water = kind === "frog",
    wet = water || kind === "duck";
  const hitAt = water ? splashAt : splatAt;
  const layer = document.createElement("canvas");
  const stains = layer.getContext("2d")!;
  const wipe = document.createElement("canvas");
  const mask = wipe.getContext("2d")!;
  const hits = wet ? [{ at: hitAt, x: 0.5, y: 0.5 }] : kind === "cat" ? prints : kind === "bunny" ? shots : [];
  const particles = hits.flatMap((hit) => debris(hit, wet ? 230 : 43));
  const drops = Array.from({ length: water ? 121 : wet ? 55 : 0 }, () => ({
    x: Math.random(),
    y: Math.random() * (water ? 0.92 : 0.74) + 0.12,
    lag: Math.random() * 1.08,
    speed: 0.02 + 0.106 * Math.random(),
    r: 0.003 + Math.random() ** 2 * 0.023,
  }));
  let sheet: HTMLCanvasElement | undefined;
  let w = 0,
    h = 0,
    unit = 0;
  let stamped = 0;
  let last: { x: number; y: number } | null = null;
  let erased = false;

  function resize(width: number, height: number) {
    w = width;
    h = height;
    unit = Math.min(w, h) / 7.5;
    for (const target of [canvas, layer, wipe]) {
      if (target === layer && kind !== "cat") continue;
      if (target === wipe && !wet && kind !== "cat") continue;
      target.width = w;
      target.height = h;
    }
    stamped = 0;
    erased = false;
    last = null;
    if (wet) sheet = splash(w, h, water);
  }
  function rub(x: number, y: number) {
    if (!wet && !stamped) return;
    const next = { x: x * w, y: y * h };
    mask.lineWidth = unit * 1.47;
    mask.lineCap = "round";
    mask.beginPath();
    mask.moveTo((last ?? next).x, (last ?? next).y);
    mask.lineTo(next.x, next.y);
    mask.stroke();
    last = next;
    erased = true;
  }
  function draw(t: number) {
    if (!hits.length || t < hits[0].at) return;
    ctx.clearRect(0, 0, w, h);
    if (kind === "cat") {
      while (stamped < prints.length && t >= prints[stamped].at) {
        const p = prints[stamped++];
        const pos = pawTarget(p, w / unit, h / unit);
        stamp(stains, w / 2 + pos.x * unit, h / 2 - pos.y * unit, unit * p.size * 1.55, p.angle);
      }
      ctx.drawImage(layer, 0, 0);
    }
    if (sheet) {
      const age = t - hitAt;
      const spread = 1 - Math.pow(1 - clamp(age / 0.32), 3);
      const drain = water ? smooth(age, 0.14, 1.94) : 0.37 * smooth(age, 0.32, 1.68) + 0.63 * smooth(age, 1.49, 4);
      const sw = w * spread * 1.65,
        sh = h * spread * 1.65;
      ctx.globalAlpha = water ? 0.92 : 0.996;
      if (drain < 1 && spread > 0) {
        const stretch = 1 + 0.16 * Math.sin(Math.PI * drain);
        ctx.drawImage(sheet, (w - sw) / 2, (h - sh * stretch) / 2 + h * drain * 1.22, sw, sh * stretch);
      }
      ctx.globalAlpha = 1;
      for (const drop of drops) {
        const elapsed = Math.max(0, age - drop.lag);
        const r = unit * 7.5 * drop.r * spread * (0.81 + 0.15 * Math.sin(drop.x * 43 + age * 4));
        if (r < 0.6) continue;
        const x = drop.x * w,
          y = drop.y * h;
        const dist = h * drop.speed * elapsed ** 1.62;
        if (y + dist > h + 3 * r) continue;
        const end = x + Math.sin(drop.x * 50 + elapsed * 2) * r * 1.86;
        ctx.lineCap = "round";
        ctx.lineWidth = r * 0.97;
        ctx.strokeStyle = water ? "#7cb6c346" : "#6c3a1aa9";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x - r, y + dist * 0.34, end + r * 0.64, y + dist * 0.65, end, y + dist);
        ctx.stroke();
        dab(ctx, end, y + dist, r, r * 1.34, water);
      }
    }
    for (const p of particles) {
      const age = t - p.hit.at - p.delay;
      if (age < 0 || age > p.life) continue;
      // Air resistance, then gravity and spin as particles separate from the impact.
      const drift = (1 - Math.exp(-age * 3.6)) * 0.69 * (wet ? 1 : 0.42);
      const x = w / 2 + (p.hit.x - 0.5) * (kind === "cat" ? Math.min(w, 11 * unit) : w) + p.dx * drift * w;
      const y =
        h / 2 +
        (p.hit.y - 0.5) * (kind === "cat" ? Math.min(h, 9 * unit) : h) +
        p.dy * drift * h +
        h * age * age * 0.88;
      const r = unit * 7.5 * p.size;
      ctx.globalAlpha = 1 - smooth(age, p.life * 0.59, p.life);
      if (kind === "bunny") {
        // The cut surface flashes as each fragment tumbles away from the glass.
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(p.spin * age);
        ctx.scale(r, r * (0.34 + 0.66 * Math.abs(Math.sin(p.spin * age * 1.74))));
        ctx.fillStyle = p.spin > 3 ? "#f19b20" : "#d25406";
        ctx.beginPath();
        ctx.moveTo(-1.51, -0.19);
        ctx.lineTo(0.56, -0.95);
        ctx.lineTo(1.54, -0.24);
        ctx.lineTo(1.08, 0.69);
        ctx.lineTo(-0.72, 0.74);
        ctx.fill();
        ctx.fillStyle = "#ff9a25";
        ellipse(ctx, -0.12, -0.13, 1.22, 0.62, -0.14);
        ctx.fillStyle = "#ffd976";
        ellipse(ctx, -0.17, -0.23, 0.66, 0.27, -0.17);
        ctx.restore();
      } else {
        ctx.fillStyle = water ? "#cef3ffb0" : "#754119d9";
        ellipse(ctx, x, y, r, r * 1.43, p.spin * age);
        ctx.fillStyle = "#ffffff96";
        ellipse(ctx, x - r * 0.24, y - r * 0.59, 0.31 * r, 0.19 * r);
      }
    }
    ctx.globalAlpha = 1;
    if (erased) {
      ctx.globalCompositeOperation = "destination-out";
      ctx.drawImage(wipe, 0, 0);
      ctx.globalCompositeOperation = "source-over";
    }
  }
  return {
    resize,
    draw,
    rub,
    release: () => {
      last = null;
    },
  };
}
