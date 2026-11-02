import type { ReactNode } from "react";
import type { CharacterDef } from "@/lib/characters";
import { SPECS, type Frame, type PartName, type Pt, type RigSpec } from "@/lib/avatars/rig2d";

/**
 * Original layered SVG characters (200×200, feet on y=190). Every moving part is its own <g>, named
 * after a PartName, so the 2D animation driver can pose it. Shared outline, shading and eye
 * treatments keep the ten characters a coherent set.
 */
export type Bind = (name: PartName) => ((el: SVGGElement | null) => void) | undefined;

const OUT = "#4a3a52";
const O = { stroke: OUT, strokeWidth: 2.2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
const PINK = "#f2a3b6";

function hex(c: string) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function mix(a: string, b: string, t: number) {
  const x = hex(a), y = hex(b);
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

interface ArtProps { c: CharacterDef; f: Frame; bind: Bind; accessory?: string | null }

/** Props for an animated part: ref + current transform/opacity from the frame. */
function part(name: PartName, f: Frame, bind: Bind) {
  return { ref: bind(name), transform: f.tf[name] || undefined, opacity: f.op[name] };
}

/** Soft top-left light, base colour, slightly deeper rim: reads as a rounded, painted form. */
function Shades({ id, colors }: { id: string; colors: Record<string, string> }) {
  return (
    <defs>
      {Object.entries(colors).map(([k, col]) => (
        <radialGradient key={k} id={`${id}-${k}`} cx="38%" cy="30%" r="78%">
          <stop offset="0%" stopColor={mix(col, "#ffffff", 0.5)} />
          <stop offset="58%" stopColor={col} />
          <stop offset="100%" stopColor={mix(col, "#5b3a5c", 0.16)} />
        </radialGradient>
      ))}
    </defs>
  );
}
const G = (id: string, k: string) => `url(#${id}-${k})`;

function Eyes({ f, bind, y, dx, rx = 6.5, ry = 8, iris, pupil = "#2b2230", slit = false }: {
  f: Frame; bind: Bind; y: number; dx: number; rx?: number; ry?: number; iris?: string; pupil?: string; slit?: boolean;
}) {
  const xs = [100 - dx, 100 + dx];
  return (
    <>
      <g {...part("eyes", f, bind)}>
        {xs.map((x) => (
          <g key={x}>
            <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={iris ?? pupil} />
            {iris && <ellipse cx={x} cy={y + 0.5} rx={slit ? rx * 0.32 : rx * 0.58} ry={slit ? ry * 0.82 : ry * 0.62} fill={pupil} />}
            <ellipse cx={x} cy={y + ry * 0.45} rx={rx * 0.7} ry={ry * 0.3} fill="#ffffff" opacity="0.14" />
            <circle cx={x + rx * 0.3} cy={y - ry * 0.38} r={Math.max(1.6, rx * 0.36)} fill="#fff" />
            <circle cx={x - rx * 0.32} cy={y + ry * 0.36} r={Math.max(0.8, rx * 0.15)} fill="#fff" opacity="0.85" />
          </g>
        ))}
      </g>
      <g {...part("eyesShut", f, bind)} fill="none" stroke={OUT} strokeWidth="2.4" strokeLinecap="round">
        {xs.map((x) => <path key={x} d={`M${x - rx} ${y} q${rx} ${ry * 0.6} ${rx * 2} 0`} />)}
      </g>
    </>
  );
}

function Mouths({ f, bind, y, w = 6, tongue = "#e57b93" }: { f: Frame; bind: Bind; y: number; w?: number; tongue?: string }) {
  return (
    <>
      <path {...part("mouthN", f, bind)} d={`M${100 - w} ${y} q${w / 2} ${w * 0.55} ${w} 0 q${w / 2} ${w * 0.55} ${w} 0`} fill="none" stroke={OUT} strokeWidth="2" strokeLinecap="round" />
      <g {...part("mouthS", f, bind)}>
        <path d={`M${100 - w - 1} ${y - 1} q${w + 1} ${w * 1.5} ${2 * w + 2} 0 z`} fill="#8a3f55" stroke={OUT} strokeWidth="1.8" strokeLinejoin="round" />
        <path d={`M${100 - w * 0.55} ${y + w * 0.62} q${w * 0.55} -${w * 0.45} ${w * 1.1} 0`} fill={tongue} />
      </g>
      <path {...part("mouthF", f, bind)} d={`M${100 - w * 0.7} ${y + 1.5} q${w * 0.7} -${w * 0.3} ${w * 1.4} 0`} fill="none" stroke={OUT} strokeWidth="2" strokeLinecap="round" />
    </>
  );
}

function Blush({ at, rx = 7.5, ry = 4.5, color = PINK }: { at: Pt; rx?: number; ry?: number; color?: string }) {
  return <ellipse cx={at[0]} cy={at[1]} rx={rx} ry={ry} fill={color} opacity="0.5" />;
}

function Sheen({ cx, cy, rx, ry, rot = -22 }: { cx: number; cy: number; rx: number; ry: number; rot?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#fff" opacity="0.42" transform={`rotate(${rot} ${cx} ${cy})`} />;
}

// --------------------------------------------------------------------------------------------- props

function HeldProps({ c, f, bind, s }: { c: CharacterDef; f: Frame; bind: Bind; s: RigSpec }) {
  const [hx, hy] = s.hold;
  const carrot = c.species === "bunny";
  return (
    <>
      <g {...part("book", f, bind)}>
        <path d={`M${hx - 25} ${hy - 9} h50 v21 h-50 z`} fill="#b9a7f4" {...O} />
        <path d={`M${hx} ${hy - 7} q-11 -6 -22 -2 v19 q11 -4 22 2 z`} fill="#fffaf2" {...O} strokeWidth={1.8} />
        <path d={`M${hx} ${hy - 7} q11 -6 22 -2 v19 q-11 -4 -22 2 z`} fill="#fffaf2" {...O} strokeWidth={1.8} />
        <path d={`M${hx - 17} ${hy - 2} h11 M${hx - 17} ${hy + 3} h9 M${hx + 6} ${hy - 2} h11 M${hx + 6} ${hy + 3} h8`} stroke="#c9bfd8" strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <g {...part("write", f, bind)}>
        <rect x={hx - 20} y={hy - 10} width="32" height="23" rx="3" fill="#fff4c9" {...O} />
        <path d={`M${hx - 15} ${hy - 2} h22 M${hx - 15} ${hy + 3} h18 M${hx - 15} ${hy + 8} h12`} stroke="#e8c97a" strokeWidth="1.5" strokeLinecap="round" />
        {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={hx - 16 + i * 6} cy={hy - 10} r="1.6" fill={OUT} />)}
        <g {...part("pencil", f, bind)}>
          <path d={`M${hx + 9} ${hy + 6} l14 -18 l5 4 l-14 18 l-6 2 z`} fill="#f6d98f" {...O} strokeWidth={1.8} />
          <path d={`M${hx + 23} ${hy - 12} l5 4 l2 -3 l-5 -4 z`} fill="#f4a7c0" {...O} strokeWidth={1.6} />
        </g>
      </g>
      <g {...part("laptop", f, bind)}>
        <ellipse cx={hx} cy={hy - 6} rx="30" ry="16" fill="#cfe6fb" opacity="0.45" />
        <rect x={hx - 25} y={hy - 20} width="50" height="30" rx="5" fill="#dfe2ec" {...O} />
        <circle cx={hx} cy={hy - 5} r="4" fill="#f4a7c0" />
        <path d={`M${hx - 30} ${hy + 10} h60 l-4 6 h-52 z`} fill="#c9cddb" {...O} />
      </g>
      <g {...part("snack", f, bind)}>
        {carrot ? (
          <>
            <path d={`M${hx - 4} ${hy - 14} q14 4 18 0 l-16 28 z`} fill="#f59e42" {...O} />
            <path d={`M${hx + 4} ${hy - 14} q-4 -8 -10 -8 M${hx + 6} ${hy - 14} q2 -9 8 -10`} stroke="#5aa86e" strokeWidth="3" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx={hx} cy={hy - 4} r="11" fill="#e2b57a" {...O} />
            {[[-4, -7], [4, -3], [-2, 2], [5, -9]].map(([x, y]) => <circle key={`${x}${y}`} cx={hx + x} cy={hy - 4 + y + 4} r="1.8" fill="#6b4630" />)}
          </>
        )}
      </g>
    </>
  );
}

/** Sparkles, sleepy Zs and bubbles float over every character. */
function Effects({ f, bind, s }: { f: Frame; bind: Bind; s: RigSpec }) {
  const [tx, ty] = s.top;
  const star = (x: number, y: number, r: number, col: string) => (
    <path key={`${x}-${y}`} d={`M${x} ${y - r} Q${x + r * 0.18} ${y - r * 0.18} ${x + r} ${y} Q${x + r * 0.18} ${y + r * 0.18} ${x} ${y + r} Q${x - r * 0.18} ${y + r * 0.18} ${x - r} ${y} Q${x - r * 0.18} ${y - r * 0.18} ${x} ${y - r} z`} fill={col} />
  );
  return (
    <>
      <g {...part("sparkles", f, bind)}>
        {star(tx - 48, ty + 6, 9, "#f6d98f")}{star(tx + 50, ty - 2, 7, "#f4a7c0")}{star(tx - 30, ty - 26, 6, "#b9a7f4")}{star(tx + 28, ty - 30, 8, "#a7cdf4")}
      </g>
      <g {...part("zzz", f, bind)} fill="#9d8cf0" fontWeight="800" fontFamily="var(--font-nunito), sans-serif">
        <text {...part("z1", f, bind)} x={tx + 28} y={ty + 4} fontSize="16">z</text>
        <text {...part("z2", f, bind)} x={tx + 34} y={ty - 4} fontSize="12">z</text>
        <text {...part("z3", f, bind)} x={tx + 24} y={ty - 2} fontSize="10">z</text>
      </g>
      <g {...part("bubbles", f, bind)} fill="#e4f0fb" stroke="#a7cdf4" strokeWidth="1.5">
        <circle {...part("b1", f, bind)} cx={tx - 30} cy={ty + 60} r="6" />
        <circle {...part("b2", f, bind)} cx={tx + 34} cy={ty + 54} r="4.5" />
        <circle {...part("b3", f, bind)} cx={tx + 10} cy={ty + 40} r="3.5" />
      </g>
    </>
  );
}

function Accessory({ kind, s, eyeDx }: { kind: string; s: RigSpec; eyeDx: number }) {
  const [tx, ty] = s.top;
  const r = s.headR;
  switch (kind) {
    case "bow":
      return (
        <g transform={`translate(${tx + r * 0.55} ${ty + 8}) rotate(18)`}>
          <path d="M0 0 l-13 -8 v16 z M0 0 l13 -8 v16 z" fill="#e2668e" {...O} strokeWidth={1.8} />
          <circle r="3.6" fill="#f4a7c0" {...O} strokeWidth={1.6} />
        </g>
      );
    case "flower":
      return (
        <g transform={`translate(${tx - r * 0.62} ${ty + 12})`}>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} rx="4" ry="7" cy="-6" fill="#fff" transform={`rotate(${a})`} stroke={OUT} strokeWidth="1.4" />)}
          <circle r="4" fill="#f6d98f" stroke={OUT} strokeWidth="1.4" />
        </g>
      );
    case "glasses":
      return (
        <g fill="rgba(255,255,255,0.18)" stroke={OUT} strokeWidth="2.4">
          <circle cx={100 - eyeDx} cy={s.eyeY} r="11" /><circle cx={100 + eyeDx} cy={s.eyeY} r="11" />
          <path d={`M${100 - eyeDx + 11} ${s.eyeY} h${eyeDx * 2 - 22}`} fill="none" />
        </g>
      );
    case "headphones":
      return (
        <g>
          <path d={`M${tx - r + 2} ${s.eyeY} Q${tx - r} ${ty - 6} ${tx} ${ty - 6} Q${tx + r} ${ty - 6} ${tx + r - 2} ${s.eyeY}`} fill="none" stroke="#7c68d8" strokeWidth="6" strokeLinecap="round" />
          <rect x={tx - r - 8} y={s.eyeY - 10} width="14" height="22" rx="7" fill="#9d8cf0" {...O} />
          <rect x={tx + r - 6} y={s.eyeY - 10} width="14" height="22" rx="7" fill="#9d8cf0" {...O} />
        </g>
      );
    case "party":
      return (
        <g transform={`translate(${tx + 6} ${ty + 4}) rotate(12)`}>
          <path d="M0 -30 l-13 28 h26 z" fill="#a7cdf4" {...O} />
          <path d="M-6 -14 h12 M-9 -6 h18" stroke="#f4a7c0" strokeWidth="2.6" />
          <circle cy="-31" r="4" fill="#f6d98f" {...O} strokeWidth={1.6} />
        </g>
      );
    case "crown":
      return (
        <g transform={`translate(${tx} ${ty + 2})`}>
          <path d="M-17 2 l3 -17 l8 9 l6 -14 l6 14 l8 -9 l3 17 z" fill="#f6d98f" {...O} />
          <circle cy="-3" r="2.6" fill="#e2668e" />
        </g>
      );
    case "halo":
      return <ellipse cx={tx} cy={ty - 12} rx="24" ry="6" fill="none" stroke="#f6d98f" strokeWidth="4" opacity="0.95" />;
    default:
      return null;
  }
}

/** Scarves wrap the neck, so they sit outside the head group. */
function Scarf({ s }: { s: RigSpec }) {
  const [nx, ny] = s.neck;
  return (
    <g>
      <path d={`M${nx - 26} ${ny - 4} q26 14 52 0 l2 9 q-28 15 -56 0 z`} fill="#b9a7f4" {...O} />
      <path d={`M${nx + 12} ${ny + 4} l8 20 l-9 2 l-6 -18 z`} fill="#9d8cf0" {...O} strokeWidth={1.8} />
    </g>
  );
}

// ---------------------------------------------------------------------------------------- species

function Bunny({ c, f, bind, id }: ArtProps & { id: string }) {
  const { body, accent } = c.colors;
  return (
    <>
      <g {...part("tail", f, bind)}><circle cx="135" cy="173" r="10" fill={G(id, "body")} {...O} /></g>
      <g {...part("legL", f, bind)}><ellipse cx="80" cy="184" rx="15" ry="7.5" fill={G(id, "body")} {...O} /><ellipse cx="78" cy="185" rx="6" ry="3" fill={accent} opacity="0.7" /></g>
      <g {...part("legR", f, bind)}><ellipse cx="120" cy="184" rx="15" ry="7.5" fill={G(id, "body")} {...O} /><ellipse cx="122" cy="185" rx="6" ry="3" fill={accent} opacity="0.7" /></g>
      <ellipse cx="100" cy="157" rx="34" ry="31" fill={G(id, "body")} {...O} />
      <ellipse cx="100" cy="164" rx="20" ry="19" fill={mix(body, "#ffffff", 0.6)} />
      <Held {...{ c, f, bind }} />
      <g {...part("armL", f, bind)}><ellipse cx="81" cy="153" rx="8" ry="11" fill={G(id, "body")} {...O} /></g>
      <g {...part("armR", f, bind)}><ellipse cx="119" cy="153" rx="8" ry="11" fill={G(id, "body")} {...O} /></g>
      <g {...part("head", f, bind)}>
        <g {...part("earL", f, bind)}>
          <ellipse cx="80" cy="40" rx="13" ry="35" fill={G(id, "body")} transform="rotate(-9 80 40)" {...O} />
          <ellipse cx="80" cy="44" rx="6" ry="25" fill={accent} transform="rotate(-9 80 44)" />
        </g>
        <g {...part("earR", f, bind)}>
          <ellipse cx="120" cy="40" rx="13" ry="35" fill={G(id, "body")} transform="rotate(9 120 40)" {...O} />
          <ellipse cx="120" cy="44" rx="6" ry="25" fill={accent} transform="rotate(9 120 44)" />
        </g>
        <ellipse cx="100" cy="105" rx="42" ry="37" fill={G(id, "body")} {...O} />
        <Sheen cx={82} cy={84} rx={13} ry={7} />
        <g {...part("face", f, bind)}>
          <g {...part("cheekL", f, bind)}><Blush at={[75, 117]} /></g>
          <g {...part("cheekR", f, bind)}><Blush at={[125, 117]} /></g>
          <Eyes f={f} bind={bind} y={103} dx={16} />
          <g {...part("nose", f, bind)}><path d="M96 113 q4 -3 8 0 q-1 4 -4 5 q-3 -1 -4 -5 z" fill={accent} stroke={OUT} strokeWidth="1.4" strokeLinejoin="round" /></g>
          <Mouths f={f} bind={bind} y={121} w={5} />
        </g>
      </g>
    </>
  );
}

function Cat({ c, f, bind, id }: ArtProps & { id: string }) {
  const { body, accent } = c.colors;
  const chest = mix(body, "#ffffff", 0.7);
  return (
    <>
      <g {...part("tail", f, bind)}>
        <path d="M124 180 C 156 184, 172 152, 158 124 C 152 112, 142 114, 145 123" fill="none" stroke={OUT} strokeWidth="15" strokeLinecap="round" />
        <path d="M124 180 C 156 184, 172 152, 158 124 C 152 112, 142 114, 145 123" fill="none" stroke={body} strokeWidth="10.6" strokeLinecap="round" />
        <path d="M160 132 C 156 118, 146 114, 145 123" fill="none" stroke={accent} strokeWidth="10.6" strokeLinecap="round" />
      </g>
      <g {...part("legL", f, bind)}><ellipse cx="73" cy="184" rx="15" ry="7.5" fill={G(id, "body")} {...O} /></g>
      <g {...part("legR", f, bind)}><ellipse cx="127" cy="184" rx="15" ry="7.5" fill={G(id, "body")} {...O} /></g>
      <ellipse cx="100" cy="159" rx="33" ry="30" fill={G(id, "body")} {...O} />
      <ellipse cx="100" cy="160" rx="16" ry="21" fill={chest} />
      <Held {...{ c, f, bind }} />
      <g {...part("armL", f, bind)}>
        <rect x="81" y="146" width="14" height="42" rx="7" fill={G(id, "body")} {...O} />
        <path d="M85 186 v-4 M91 186 v-4" stroke={OUT} strokeWidth="1.4" strokeLinecap="round" />
      </g>
      <g {...part("armR", f, bind)}>
        <rect x="105" y="146" width="14" height="42" rx="7" fill={G(id, "body")} {...O} />
        <path d="M109 186 v-4 M115 186 v-4" stroke={OUT} strokeWidth="1.4" strokeLinecap="round" />
      </g>
      <g {...part("head", f, bind)}>
        <g {...part("earL", f, bind)}>
          <path d="M59 98 Q56 62 65 44 Q80 56 93 74 Z" fill={G(id, "body")} {...O} />
          <path d="M65 88 Q64 68 68 56 Q77 64 85 74 Z" fill="#f4b1a7" />
        </g>
        <g {...part("earR", f, bind)}>
          <path d="M141 98 Q144 62 135 44 Q120 56 107 74 Z" fill={G(id, "body")} {...O} />
          <path d="M135 88 Q136 68 132 56 Q123 64 115 74 Z" fill="#f4b1a7" />
        </g>
        <ellipse cx="100" cy="109" rx="46" ry="37" fill={G(id, "body")} {...O} />
        <path d="M100 74 v10 M90 76 l2 8 M110 76 l-2 8" stroke={accent} strokeWidth="3.4" strokeLinecap="round" />
        <path d="M55 108 l9 2 M56 116 l8 0 M145 108 l-9 2 M144 116 l-8 0" stroke={accent} strokeWidth="3" strokeLinecap="round" />
        <Sheen cx={80} cy={88} rx={13} ry={6} />
        <g {...part("face", f, bind)}>
          <g {...part("cheekL", f, bind)}><Blush at={[73, 119]} rx={7} ry={4} /></g>
          <g {...part("cheekR", f, bind)}><Blush at={[127, 119]} rx={7} ry={4} /></g>
          <Eyes f={f} bind={bind} y={104} dx={18} rx={7.5} ry={8.5} iris="#86c47a" slit />
          <ellipse cx="93" cy="124" rx="8.5" ry="6.5" fill={chest} />
          <ellipse cx="107" cy="124" rx="8.5" ry="6.5" fill={chest} />
          <g {...part("nose", f, bind)}><path d="M96 116 h8 q-1 4 -4 5 q-3 -1 -4 -5 z" fill="#f08fa4" stroke={OUT} strokeWidth="1.4" strokeLinejoin="round" /></g>
          <Mouths f={f} bind={bind} y={124} w={5} />
          <g stroke={OUT} strokeOpacity="0.55" strokeWidth="1.3" strokeLinecap="round">
            <path d="M80 120 l-17 -3" /><path d="M80 125 l-17 2" /><path d="M120 120 l17 -3" /><path d="M120 125 l17 2" />
          </g>
        </g>
      </g>
      <g {...part("toy", f, bind)}>
        <path d="M150 42 q4 14 -2 26" stroke={OUT} strokeWidth="1.2" fill="none" opacity="0.6" />
        <circle cx="148" cy="74" r="9" fill="#f4a7c0" {...O} />
        <path d="M141 70 q7 4 14 0 M142 77 q6 -5 13 1" stroke="#e2668e" strokeWidth="1.4" fill="none" />
      </g>
    </>
  );
}

function Elephant({ c, f, bind, id }: ArtProps & { id: string }) {
  const { body, cheek } = c.colors;
  const seg = (x: number, y: number, w: number, h: number) => <rect x={x} y={y} width={w} height={h} rx={w / 2} fill={G(id, "body")} {...O} />;
  return (
    <>
      <g {...part("tail", f, bind)}>
        <path d="M134 168 q10 4 12 12" stroke={OUT} strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M144 178 l4 6 l-6 -1 z" fill={OUT} />
      </g>
      <g {...part("legL", f, bind)}>
        <rect x="70" y="160" width="25" height="30" rx="10" fill={G(id, "body")} {...O} />
        {[76, 82.5, 89].map((x) => <ellipse key={x} cx={x} cy="187" rx="2.6" ry="1.8" fill="#fbf8f4" />)}
      </g>
      <g {...part("legR", f, bind)}>
        <rect x="105" y="160" width="25" height="30" rx="10" fill={G(id, "body")} {...O} />
        {[111, 117.5, 124].map((x) => <ellipse key={x} cx={x} cy="187" rx="2.6" ry="1.8" fill="#fbf8f4" />)}
      </g>
      <ellipse cx="100" cy="151" rx="40" ry="31" fill={G(id, "body")} {...O} />
      <ellipse cx="100" cy="158" rx="22" ry="17" fill={mix(body, "#ffffff", 0.35)} />
      <Held {...{ c, f, bind }} />
      <g {...part("head", f, bind)}>
        <g {...part("earL", f, bind)}>
          <ellipse cx="50" cy="104" rx="30" ry="33" fill={G(id, "ear")} {...O} />
          <ellipse cx="53" cy="105" rx="18" ry="22" fill={cheek} opacity="0.55" />
        </g>
        <g {...part("earR", f, bind)}>
          <ellipse cx="150" cy="104" rx="30" ry="33" fill={G(id, "ear")} {...O} />
          <ellipse cx="147" cy="105" rx="18" ry="22" fill={cheek} opacity="0.55" />
        </g>
        <ellipse cx="100" cy="101" rx="39" ry="34" fill={G(id, "body")} {...O} />
        <path d="M94 68 q2 -8 6 -9 q2 6 0 10 M104 68 q3 -7 7 -6" stroke={OUT} strokeWidth="2" fill="none" strokeLinecap="round" />
        <Sheen cx={82} cy={82} rx={12} ry={6} />
        <g {...part("face", f, bind)}>
          <g {...part("cheekL", f, bind)}><Blush at={[74, 114]} /></g>
          <g {...part("cheekR", f, bind)}><Blush at={[126, 114]} /></g>
          <Eyes f={f} bind={bind} y={97} dx={17} rx={6} ry={7.5} />
          <Mouths f={f} bind={bind} y={126} w={4} />
          <g {...part("trunk1", f, bind)}>
            {seg(91, 108, 18, 26)}
            <g {...part("trunk2", f, bind)}>
              {seg(92.5, 126, 15, 23)}
              <g {...part("trunk3", f, bind)}>
                {seg(94, 141, 12, 19)}
                <ellipse cx="100" cy="158" rx="7.5" ry="4.2" fill={G(id, "body")} {...O} />
                <ellipse cx="97.5" cy="158" rx="1.4" ry="1.8" fill={OUT} /><ellipse cx="102.5" cy="158" rx="1.4" ry="1.8" fill={OUT} />
              </g>
            </g>
          </g>
        </g>
      </g>
    </>
  );
}

function Pig({ c, f, bind, id }: ArtProps & { id: string }) {
  const { body, accent } = c.colors;
  const hoof = mix(accent, "#5b3a5c", 0.35);
  return (
    <>
      <g {...part("tail", f, bind)}>
        <path d="M134 164 q11 -2 10 -10 q-1 -7 -7 -4 q-5 3 1 7 q7 2 10 -5" fill="none" stroke={OUT} strokeWidth="5.6" strokeLinecap="round" />
        <path d="M134 164 q11 -2 10 -10 q-1 -7 -7 -4 q-5 3 1 7 q7 2 10 -5" fill="none" stroke={accent} strokeWidth="3" strokeLinecap="round" />
      </g>
      <g {...part("legL", f, bind)}><rect x="75" y="166" width="18" height="24" rx="7" fill={G(id, "body")} {...O} /><path d="M76 184 h16 v1 q0 5 -5 5 h-6 q-5 0 -5 -5 z" fill={hoof} /></g>
      <g {...part("legR", f, bind)}><rect x="107" y="166" width="18" height="24" rx="7" fill={G(id, "body")} {...O} /><path d="M108 184 h16 v1 q0 5 -5 5 h-6 q-5 0 -5 -5 z" fill={hoof} /></g>
      <ellipse cx="100" cy="152" rx="40" ry="32" fill={G(id, "body")} {...O} />
      <ellipse cx="100" cy="160" rx="23" ry="17" fill={mix(body, "#ffffff", 0.45)} />
      <Held {...{ c, f, bind }} />
      <g {...part("armL", f, bind)}><ellipse cx="79" cy="159" rx="8" ry="12" fill={G(id, "body")} {...O} /><path d="M73 166 q6 4 12 0" stroke={hoof} strokeWidth="3" fill="none" strokeLinecap="round" /></g>
      <g {...part("armR", f, bind)}><ellipse cx="121" cy="159" rx="8" ry="12" fill={G(id, "body")} {...O} /><path d="M115 166 q6 4 12 0" stroke={hoof} strokeWidth="3" fill="none" strokeLinecap="round" /></g>
      <g {...part("head", f, bind)}>
        <g {...part("earL", f, bind)}><path d="M62 94 Q54 66 64 56 Q80 62 90 80 Q76 80 70 92 Z" fill={G(id, "ear")} {...O} /></g>
        <g {...part("earR", f, bind)}><path d="M138 94 Q146 66 136 56 Q120 62 110 80 Q124 80 130 92 Z" fill={G(id, "ear")} {...O} /></g>
        <ellipse cx="100" cy="105" rx="42" ry="36" fill={G(id, "body")} {...O} />
        <Sheen cx={80} cy={85} rx={13} ry={6} />
        <g {...part("face", f, bind)}>
          <g {...part("cheekL", f, bind)}><Blush at={[70, 116]} rx={8} ry={5} color="#ef8fab" /></g>
          <g {...part("cheekR", f, bind)}><Blush at={[130, 116]} rx={8} ry={5} color="#ef8fab" /></g>
          <Eyes f={f} bind={bind} y={98} dx={20} rx={5.5} ry={7} />
          <g {...part("nose", f, bind)}>
            <ellipse cx="100" cy="117" rx="16" ry="11.5" fill={G(id, "snout")} {...O} />
            <ellipse cx="94.5" cy="117" rx="2.6" ry="4" fill="#9b4a63" /><ellipse cx="105.5" cy="117" rx="2.6" ry="4" fill="#9b4a63" />
          </g>
          <Mouths f={f} bind={bind} y={133} w={4.5} />
        </g>
      </g>
    </>
  );
}

/** Hamster anatomy: low plump body, big head, bulging cheek pouches, tiny side ears, pink nose, no tail. */
function Hamster({ c, f, bind, id }: ArtProps & { id: string }) {
  const brown = c.id === "hamster_brown";
  const belly = c.colors.belly ?? "#ffffff";
  const cap = brown ? "#a8703f" : "#efe2d3";
  return (
    <>
      <g {...part("legL", f, bind)}><ellipse cx="78" cy="188" rx="9" ry="4" fill={PINK} {...O} strokeWidth={1.8} /></g>
      <g {...part("legR", f, bind)}><ellipse cx="122" cy="188" rx="9" ry="4" fill={PINK} {...O} strokeWidth={1.8} /></g>
      <ellipse cx="100" cy="165" rx="47" ry="26" fill={G(id, "body")} {...O} />
      {brown && <path d="M58 158 q42 -22 84 0 q-6 -14 -42 -16 q-36 2 -42 16 z" fill={cap} opacity="0.75" />}
      <ellipse cx="100" cy="172" rx="28" ry="15" fill={belly} />
      <Held {...{ c, f, bind }} />
      <g {...part("armL", f, bind)}><ellipse cx="88" cy="164" rx="6" ry="5" fill={PINK} {...O} strokeWidth={1.8} /></g>
      <g {...part("armR", f, bind)}><ellipse cx="112" cy="164" rx="6" ry="5" fill={PINK} {...O} strokeWidth={1.8} /></g>
      <g {...part("head", f, bind)}>
        <g {...part("earL", f, bind)}><circle cx="66" cy="92" r="11" fill={brown ? cap : G(id, "body")} {...O} /><circle cx="67" cy="93" r="6" fill={PINK} /></g>
        <g {...part("earR", f, bind)}><circle cx="134" cy="92" r="11" fill={brown ? cap : G(id, "body")} {...O} /><circle cx="133" cy="93" r="6" fill={PINK} /></g>
        <ellipse cx="100" cy="124" rx="44" ry="37" fill={G(id, "body")} {...O} />
        <ellipse cx="100" cy="102" rx="29" ry="14" fill={cap} opacity={brown ? 0.9 : 0.55} />
        {brown && <path d="M100 92 q5 10 0 24 q-5 -14 0 -24 z" fill={belly} opacity="0.85" />}
        <Sheen cx={80} cy={100} rx={12} ry={6} />
        <g {...part("face", f, bind)}>
          <g {...part("cheekL", f, bind)}>
            <ellipse cx="66" cy="137" rx="17" ry="15" fill={G(id, "body")} {...O} />
            <ellipse cx="69" cy="142" rx="10" ry="7" fill={belly} />
            <Blush at={[66, 132]} rx={6.5} ry={3.8} />
          </g>
          <g {...part("cheekR", f, bind)}>
            <ellipse cx="134" cy="137" rx="17" ry="15" fill={G(id, "body")} {...O} />
            <ellipse cx="131" cy="142" rx="10" ry="7" fill={belly} />
            <Blush at={[134, 132]} rx={6.5} ry={3.8} />
          </g>
          <ellipse cx="100" cy="140" rx="15" ry="10" fill={belly} />
          <Eyes f={f} bind={bind} y={121} dx={18} rx={5.5} ry={6.5} />
          <g {...part("nose", f, bind)}><ellipse cx="100" cy="133" rx="3.8" ry="2.8" fill="#ee8ea4" stroke={OUT} strokeWidth="1.3" /></g>
          <Mouths f={f} bind={bind} y={139} w={3.5} />
          {/* Held up to the mouth for nibbling, in front of the chin. */}
          <g {...part("seed", f, bind)}>
            <path d="M100 145 q8 7 0 18 q-8 -11 0 -18 z" fill="#4b3a33" {...O} strokeWidth={1.6} />
            <path d="M100 148 v12" stroke="#efe2cf" strokeWidth="1.6" strokeLinecap="round" />
          </g>
          <g stroke={OUT} strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round">
            <path d="M88 136 l-11 -3" /><path d="M88 140 l-11 1" /><path d="M112 136 l11 -3" /><path d="M112 140 l11 1" />
          </g>
        </g>
      </g>
    </>
  );
}

const OUTFIT: Record<string, { top: string; trim: string; pants: string }> = {
  gojo: { top: "#262a3a", trim: "#1a1d28", pants: "#20232f" },
  yuji: { top: "#2b3150", trim: "#c94d5c", pants: "#23283f" },
  ichigo: { top: "#1f1f26", trim: "#f4f1ea", pants: "#1a1a20" },
  helly: { top: "#2f5a63", trim: "#f6f1e7", pants: "#3b3f4a" },
};

/** Chibi people: big head, short body, readable hair silhouettes. Fan-inspired, original drawings. */
function Human({ c, f, bind, id }: ArtProps & { id: string }) {
  const style = c.hair ?? "yuji";
  const o = OUTFIT[style];
  const hair = c.colors.hair ?? "#333";
  return (
    <>
      {style === "ichigo" && (
        <g {...part("swordBack", f, bind)}>
          <path d="M60 176 L134 90 L146 98 L74 186 Z" fill="#dfe3ea" {...O} />
          <path d="M134 90 l10 -12 l10 8 l-8 12 z" fill="#3b3440" {...O} />
        </g>
      )}
      {style === "helly" && <path d="M56 86 Q52 38 100 36 Q148 38 144 86 Q150 124 140 152 Q126 144 124 126 L76 126 Q74 144 60 152 Q50 124 56 86 Z" fill={G(id, "hair")} {...O} />}
      <g {...part("legL", f, bind)}>
        <rect x="82" y="162" width="15" height="20" rx="5" fill={o.pants} {...O} />
        <ellipse cx="88" cy="185" rx="11" ry="6" fill="#2b2733" {...O} />
      </g>
      <g {...part("legR", f, bind)}>
        <rect x="103" y="162" width="15" height="20" rx="5" fill={o.pants} {...O} />
        <ellipse cx="112" cy="185" rx="11" ry="6" fill="#2b2733" {...O} />
      </g>
      <path d="M76 172 Q73 140 82 131 Q100 123 118 131 Q127 140 124 172 Z" fill={G(id, "top")} {...O} />
      {style === "gojo" && <path d="M100 132 v38" stroke="#4a5068" strokeWidth="1.6" />}
      {style === "yuji" && (
        <>
          <path d="M80 133 Q100 118 120 133 Q112 145 100 142 Q88 145 80 133 Z" fill={o.trim} {...O} />
          {[150, 160].map((y) => <circle key={y} cx="100" cy={y} r="2.2" fill="#e9c46a" />)}
        </>
      )}
      {style === "ichigo" && (
        <>
          <path d="M88 129 L100 152 L112 129" fill="none" stroke={OUT} strokeWidth="8.4" strokeLinejoin="round" />
          <path d="M88 129 L100 152 L112 129" fill="none" stroke={o.trim} strokeWidth="5" strokeLinejoin="round" />
          <rect x="77" y="160" width="46" height="5" rx="2" fill="#3a3a44" />
        </>
      )}
      {style === "helly" && (
        <>
          <path d="M88 128 L100 142 L112 128 L106 126 L100 132 L94 126 Z" fill={o.trim} {...O} strokeWidth={1.6} />
          <path d="M92 130 Q98 150 106 156" stroke="#3a6fb0" strokeWidth="1.6" fill="none" />
          <rect x="102" y="152" width="11" height="14" rx="2" fill="#f6f1e7" {...O} strokeWidth={1.4} />
          <rect x="102" y="152" width="11" height="4" fill="#3a6fb0" />
        </>
      )}
      <Held {...{ c, f, bind }} />
      <g {...part("armL", f, bind)}>
        <rect x="69" y="131" width="14" height="31" rx="7" fill={G(id, "top")} {...O} />
        <circle cx="76" cy="165" r="6.5" fill={G(id, "skin")} {...O} />
        {style === "gojo" && (
          <g {...part("orb", f, bind)}>
            <circle cx="72" cy="176" r="14" fill="#7fc8f8" opacity="0.28" />
            <circle cx="72" cy="176" r="8" fill="#9ad8ff" stroke="#3f8fd6" strokeWidth="1.8" />
            <circle cx="69.5" cy="173.5" r="2.4" fill="#fff" />
          </g>
        )}
      </g>
      <g {...part("armR", f, bind)}>
        {style === "ichigo" && (
          <g {...part("swordHand", f, bind)}>
            <rect x="120" y="168" width="10" height="9" rx="2" fill="#3b3440" {...O} strokeWidth={1.6} />
            <path d="M118 177 h14 l-1 46 l-6 8 l-6 -8 z" fill="#dfe3ea" {...O} />
          </g>
        )}
        <rect x="117" y="131" width="14" height="31" rx="7" fill={G(id, "top")} {...O} />
        <circle cx="124" cy="165" r="6.5" fill={G(id, "skin")} {...O} />
      </g>
      <g {...part("head", f, bind)}>
        <rect x="93" y="114" width="14" height="14" rx="5" fill={G(id, "skin")} {...O} />
        {style === "gojo" && <path d="M84 126 Q100 134 116 126 L116 116 Q100 124 84 116 Z" fill={o.trim} {...O} />}
        <ellipse cx="59" cy="92" rx="6" ry="8" fill={G(id, "skin")} {...O} />
        <ellipse cx="141" cy="92" rx="6" ry="8" fill={G(id, "skin")} {...O} />
        <ellipse cx="100" cy="84" rx="41" ry="40" fill={G(id, "skin")} {...O} />
        <g {...part("face", f, bind)}>
          <Blush at={[78, 104]} rx={7} ry={4} color={c.colors.cheek} />
          <Blush at={[122, 104]} rx={7} ry={4} color={c.colors.cheek} />
          {style !== "gojo" && <Eyes f={f} bind={bind} y={92} dx={15} rx={6.5} ry={8.5} iris={c.colors.eye} pupil="#231c22" />}
          {style === "ichigo" && <path d="M78 79 l12 3 M122 79 l-12 3" stroke={mix(hair, "#5b3a2c", 0.4)} strokeWidth="3" strokeLinecap="round" />}
          {style === "helly" && <path d="M79 80 q7 -3 13 0 M108 80 q7 -3 13 0" stroke="#8a3626" strokeWidth="2.4" fill="none" strokeLinecap="round" />}
          {style === "yuji" && <path d="M76 101 q3 3 7 2 M117 103 q4 1 7 -2" stroke="#c98a7a" strokeWidth="1.6" fill="none" strokeLinecap="round" />}
          <Mouths f={f} bind={bind} y={108} w={4.5} />
        </g>
        <Hair style={style} id={id} />
        {style === "gojo" && <path d="M58 80 Q100 74 142 80 L142 97 Q100 92 58 97 Z" fill="#191b24" {...O} />}
      </g>
    </>
  );
}

function Hair({ style, id }: { style: string; id: string }) {
  const fill = G(id, "hair");
  switch (style) {
    case "gojo":
      return <path d="M57 86 Q53 54 70 42 L66 24 L82 34 L88 12 L100 30 L112 10 L117 32 L132 20 L130 40 Q147 54 143 86 Q134 66 118 60 L112 70 L104 58 Q88 58 78 68 L74 60 Q62 68 57 86 Z" fill={fill} {...O} />;
    case "yuji":
      return (
        <>
          <path d="M59 84 Q57 62 66 54 L70 74 Z M141 84 Q143 62 134 54 L130 74 Z" fill="#5a3b33" {...O} />
          <path d="M62 74 Q58 52 74 44 L72 32 L85 40 L91 28 L99 40 L109 28 L113 42 L126 34 L125 46 Q142 56 138 74 Q128 62 114 60 Q96 54 80 62 Q68 66 62 74 Z" fill={fill} {...O} />
        </>
      );
    case "ichigo":
      return <path d="M55 92 Q48 56 68 40 L58 30 L77 31 L79 12 L94 27 L104 8 L112 27 L127 14 L127 33 L146 28 L137 44 Q152 60 145 92 Q139 72 129 66 L126 77 L118 64 L110 75 L106 62 L96 73 L92 62 L84 73 L80 64 Q64 72 55 92 Z" fill={fill} {...O} />;
    case "helly":
      return <path d="M57 88 Q55 44 100 41 Q145 44 143 88 Q138 64 122 56 Q108 68 82 66 Q66 70 57 88 Z" fill={fill} {...O} />;
    default:
      return null;
  }
}

/** Held props render between the body and the arms so paws hold them. */
function Held({ c, f, bind }: { c: CharacterDef; f: Frame; bind: Bind }) {
  return <HeldProps c={c} f={f} bind={bind} s={SPECS[c.species]} />;
}

const EYE_DX: Record<string, number> = { bunny: 16, cat: 18, elephant: 17, pig: 20, hamster: 18, human: 15 };

/** The whole character, ready to drop into any SVG at 200×200 units. */
export function CharacterArt({ c, f, bind, accessory }: ArtProps) {
  const s = SPECS[c.species];
  const id = `sv-${c.id}`;
  const { body, accent } = c.colors;
  const shades: Record<string, string> = { body, ear: c.species === "elephant" ? c.colors.accent : accent, snout: accent };
  if (c.species === "human") {
    shades.skin = c.colors.body;
    shades.hair = c.colors.hair ?? "#333";
    shades.top = OUTFIT[c.hair ?? "yuji"].top;
  }
  let art: ReactNode;
  switch (c.species) {
    case "bunny": art = <Bunny c={c} f={f} bind={bind} id={id} />; break;
    case "cat": art = <Cat c={c} f={f} bind={bind} id={id} />; break;
    case "elephant": art = <Elephant c={c} f={f} bind={bind} id={id} />; break;
    case "pig": art = <Pig c={c} f={f} bind={bind} id={id} />; break;
    case "hamster": art = <Hamster c={c} f={f} bind={bind} id={id} />; break;
    default: art = <Human c={c} f={f} bind={bind} id={id} />;
  }
  return (
    <g>
      <Shades id={id} colors={shades} />
      <g {...part("root", f, bind)}>
        {art}
        {accessory === "scarf" && <Scarf s={s} />}
        {accessory && accessory !== "scarf" && (
          // Accessories ride on the head so they move with it.
          <g transform={f.tf.head || undefined} data-follow="head">
            <Accessory kind={accessory} s={s} eyeDx={EYE_DX[c.species]} />
          </g>
        )}
        <Effects f={f} bind={bind} s={s} />
      </g>
    </g>
  );
}
