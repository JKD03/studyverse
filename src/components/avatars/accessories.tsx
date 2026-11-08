/**
 * Cosmetic accessories (bow, flower, glasses, headphones, party hat, crown, halo, scarf), drawn in
 * a canonical head frame (eyes 17 either side of x=100 at y=95) and scaled onto each pet's face.
 */

const OUT = "var(--sv-out, #4a3a52)";
const O = { stroke: OUT, strokeWidth: 2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

interface Head { top: [number, number]; headR: number; eyeY: number; neck: [number, number] }
const CANON: Head = { top: [100, 58], headR: 40, eyeY: 95, neck: [100, 136] };

function Accessory({ kind, s, eyeDx }: { kind: string; s: Head; eyeDx: number }) {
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
function Scarf({ s }: { s: Head }) {
  const [nx, ny] = s.neck;
  return (
    <g>
      <path d={`M${nx - 26} ${ny - 4} q26 14 52 0 l2 9 q-28 15 -56 0 z`} fill="#b9a7f4" {...O} />
      <path d={`M${nx + 12} ${ny + 4} l8 20 l-9 2 l-6 -18 z`} fill="#9d8cf0" {...O} strokeWidth={1.8} />
    </g>
  );
}

/** An accessory on a pet: `x, y` is the eye midpoint and `dx` half the eye spacing, in the caller's units. */
export function AccessoryOn({ kind, x, y, dx }: { kind: string; x: number; y: number; dx: number }) {
  const k = dx / 17;
  return (
    <g transform={`translate(${x} ${y}) scale(${k}) translate(-100 -95)`} style={{ ["--sv-out" as string]: "#4a3a52" }}>
      {kind === "scarf" ? <Scarf s={CANON} /> : <Accessory kind={kind} s={CANON} eyeDx={17} />}
    </g>
  );
}
