"use client";

import { useSyncExternalStore } from "react";

/**
 * The illustrated study corner (800×360 SVG units, floor from y≈262). Furniture positions match
 * the controller's spots: desk on the left, cushion on the right, snack plate in front of it.
 */
const OUT = "#4a3a52";
const O = { stroke: OUT, strokeWidth: 2.2, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

const noop = () => () => {};
const nightNow = () => { const h = new Date().getHours(); return h >= 19 || h < 6; };

export function RoomBack({ decor, snack }: { decor: string[]; snack: "seeds" | "cookie" | "carrot" }) {
  const has = (id: string) => decor.includes(id);
  const night = useSyncExternalStore(noop, nightNow, () => false);
  const wall = has("decor-wall-lavender") ? ["#f1ecfd", "#e5ddfa"] : has("decor-wall-mint") ? ["#ecf8f1", "#dcf0e5"] : ["#fcf6f1", "#f6e7e6"];
  return (
    <g>
      <defs>
        <linearGradient id="room-wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={wall[0]} /><stop offset="1" stopColor={wall[1]} /></linearGradient>
        <linearGradient id="room-floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ecd9c4" /><stop offset="1" stopColor="#e2cbb3" /></linearGradient>
        <linearGradient id="room-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={night ? "#2c2d58" : "#bfdcf7"} /><stop offset="1" stopColor={night ? "#56478a" : "#fbe9e4"} />
        </linearGradient>
        <radialGradient id="room-lamp" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#fff1c9" stopOpacity={night ? 0.85 : 0.45} /><stop offset="1" stopColor="#fff1c9" stopOpacity="0" /></radialGradient>
        <pattern id="room-dots" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="13" cy="13" r="1.6" fill="#ffffff" opacity="0.7" /></pattern>
      </defs>

      {/* wall + floor */}
      {/* Wall and floor run well past the frame so any card shape shows more room, never empty space. */}
      <rect x="-800" y="-400" width="2400" height="664" fill="url(#room-wall)" />
      <rect x="-800" y="-400" width="2400" height="664" fill="url(#room-dots)" />
      <rect x="-800" y="262" width="2400" height="400" fill="url(#room-floor)" />
      <path d="M-800 294 H1600 M-800 330 H1600 M-800 372 H1600" stroke="#d6bfa6" strokeWidth="1.6" opacity="0.6" />
      <rect x="-800" y="256" width="2400" height="8" fill="#fffaf5" stroke="#e7d6c8" />

      {/* window */}
      <g>
        <rect x="334" y="38" width="136" height="118" rx="14" fill="#fffaf5" {...O} />
        <rect x="346" y="50" width="112" height="94" rx="8" fill="url(#room-sky)" />
        {night ? (
          <>
            <circle cx="430" cy="74" r="11" fill="#fff6d8" />
            <circle cx="425" cy="70" r="11" fill="#3b366c" />
            {[[364, 70], [392, 92], [440, 116], [372, 124], [410, 60]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" fill="#fff6d8" />)}
          </>
        ) : (
          <>
            <circle cx="430" cy="76" r="12" fill="#fff4cf" />
            <ellipse cx="380" cy="112" rx="22" ry="8" fill="#ffffff" opacity="0.9" />
            <ellipse cx="396" cy="106" rx="14" ry="8" fill="#ffffff" opacity="0.9" />
          </>
        )}
        <path d="M402 50 V144 M346 97 H458" stroke="#fffaf5" strokeWidth="5" />
        <path d="M326 42 q-14 56 -4 118 q14 -6 22 -2 q-12 -60 2 -118 z" fill="#f6c9d6" {...O} />
        <path d="M478 42 q14 56 4 118 q-14 -6 -22 -2 q12 -60 -2 -118 z" fill="#f6c9d6" {...O} />
        <rect x="326" y="154" width="152" height="9" rx="4" fill="#fffaf5" {...O} />
        {has("decor-cactus") && (
          <g transform="translate(450 132)">
            <path d="M-8 22 h16 l-2 10 h-12 z" fill="#e8a27c" {...O} />
            <path d="M-5 22 v-18 q5 -8 10 0 v18 z M5 12 h5 v-6 q3 -3 4 1 v9 h-9" fill="#8fcf9f" {...O} />
          </g>
        )}
      </g>

      {/* wall shelf */}
      <g>
        <rect x="560" y="112" width="104" height="8" rx="3" fill="#d7a77a" {...O} />
        {[[572, "#b9a7f4", 26], [584, "#f4a7c0", 22], [596, "#a7e2c6", 28]].map(([x, col, h]) => (
          <rect key={x as number} x={x as number} y={112 - (h as number)} width="10" height={h as number} rx="2" fill={col as string} {...O} strokeWidth={1.8} />
        ))}
        <path d="M630 112 v-10 h-6 q0 -12 12 -12 q12 0 12 12 h-6 v10 z" fill="#f6d98f" {...O} strokeWidth={1.8} />
      </g>

      {has("decor-poster") && (
        <g transform="translate(212 52)">
          <rect width="70" height="88" rx="6" fill="#fffaf5" {...O} />
          <circle cx="35" cy="36" r="18" fill="#f4a7c0" opacity="0.8" />
          <path d="M14 70 q21 -16 42 0" stroke="#b9a7f4" strokeWidth="5" fill="none" strokeLinecap="round" />
          <text x="35" y="42" textAnchor="middle" fontSize="16" fontWeight="800" fill={OUT} fontFamily="var(--font-nunito), sans-serif">{"{ }"}</text>
        </g>
      )}

      {has("decor-lights") && (
        <g>
          <path d="M120 18 Q300 54 400 26 Q520 0 690 30" fill="none" stroke="#7d6b85" strokeWidth="1.6" />
          {[150, 200, 250, 300, 350, 450, 500, 550, 600, 650].map((x, i) => {
            const y = x < 400 ? 18 + Math.sin(((x - 120) / 280) * Math.PI) * 20 : 26 - Math.sin(((x - 400) / 290) * Math.PI) * 10 + 2;
            const col = ["#f6d98f", "#f4a7c0", "#a7cdf4", "#a7e2c6"][i % 4];
            return (
              <g key={x}>
                <circle cx={x} cy={y + 8} r="9" fill={col} opacity={night ? 0.45 : 0.2} />
                <ellipse cx={x} cy={y + 8} rx="4" ry="5.5" fill={col} stroke={OUT} strokeWidth="1.2" />
              </g>
            );
          })}
        </g>
      )}

      {has("decor-rug") && (
        <g>
          <ellipse cx="420" cy="318" rx="160" ry="28" fill="#ddd5fb" {...O} />
          <ellipse cx="420" cy="318" rx="128" ry="20" fill="none" stroke="#f4a7c0" strokeWidth="4" />
        </g>
      )}

      {/* desk */}
      <g>
        <ellipse cx="240" cy="300" rx="100" ry="8" fill="#3a2a40" opacity="0.08" />
        <rect x="160" y="236" width="11" height="64" rx="4" fill="#c08b5f" {...O} />
        <rect x="309" y="236" width="11" height="64" rx="4" fill="#c08b5f" {...O} />
        <rect x="246" y="234" width="64" height="30" rx="5" fill="#d7a77a" {...O} />
        <circle cx="278" cy="249" r="2.6" fill={OUT} />
        <rect x="148" y="222" width="184" height="15" rx="6" fill="#dcae80" {...O} />
        {/* laptop */}
        <path d="M196 220 h66 l-4 4 h-58 z" fill="#c9cddb" {...O} strokeWidth={1.8} />
        <rect x="203" y="184" width="52" height="36" rx="5" fill="#2f3044" {...O} />
        <path d="M210 194 h18 M210 201 h28 M216 208 h20" stroke="#b9a7f4" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M232 194 h12" stroke="#f4a7c0" strokeWidth="2.4" strokeLinecap="round" />
        {/* notebook */}
        <rect x="160" y="214" width="28" height="8" rx="2" fill="#fff4c9" {...O} strokeWidth={1.8} />
        {/* lamp */}
        <ellipse cx="306" cy="150" rx="60" ry="60" fill="url(#room-lamp)" />
        <ellipse cx="308" cy="221" rx="12" ry="3" fill="#b9a7f4" {...O} strokeWidth={1.8} />
        <path d="M308 219 L300 182 L312 162" fill="none" stroke={OUT} strokeWidth="3" strokeLinecap="round" />
        <path d="M298 160 l26 -6 l4 16 q-16 8 -30 6 z" fill="#f6d98f" {...O} />
        {has("decor-mug") && (
          <g transform="translate(276 204)">
            <rect width="16" height="18" rx="4" fill="#f4a7c0" {...O} strokeWidth={1.8} />
            <path d="M16 5 q7 0 7 5 q0 5 -7 5" fill="none" stroke={OUT} strokeWidth="1.8" />
            <path d="M4 -4 q3 -4 0 -8 M10 -4 q3 -4 0 -8" stroke="#cdbfd6" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          </g>
        )}
      </g>

      {has("decor-books") && (
        <g transform="translate(96 268)">
          <rect x="0" y="22" width="44" height="10" rx="2" fill="#a7cdf4" {...O} strokeWidth={1.8} />
          <rect x="4" y="12" width="38" height="10" rx="2" fill="#f4a7c0" {...O} strokeWidth={1.8} />
          <rect x="2" y="2" width="40" height="10" rx="2" fill="#f6d98f" {...O} strokeWidth={1.8} />
        </g>
      )}

      {/* plant */}
      <g transform={has("decor-plant") ? "translate(712 250) scale(1.35)" : "translate(712 266)"}>
        <path d="M-16 0 h32 l-4 28 h-24 z" fill="#e8a27c" {...O} />
        <path d="M0 0 q-24 -10 -24 -34 q18 4 24 30 M0 0 q22 -14 20 -40 q-18 8 -20 36 M0 0 q-2 -28 6 -48 q8 22 -6 48" fill="#8fcf9f" {...O} strokeWidth={1.8} />
      </g>

      {/* rest cushion */}
      <g>
        <ellipse cx="589" cy="324" rx="58" ry="10" fill="#3a2a40" opacity="0.08" />
        <ellipse cx="589" cy="316" rx="56" ry="17" fill="#f6c9d6" {...O} />
        <ellipse cx="584" cy="310" rx="38" ry="8" fill="#fde4ec" />
      </g>

      {/* snack plate */}
      <g transform="translate(499 322)">
        <ellipse rx="22" ry="7" fill="#fffaf5" {...O} strokeWidth={1.8} />
        {snack === "cookie" && <><circle cx="-6" cy="-4" r="6" fill="#e2b57a" stroke={OUT} strokeWidth="1.4" /><circle cx="7" cy="-3" r="5" fill="#e2b57a" stroke={OUT} strokeWidth="1.4" /></>}
        {snack === "carrot" && <path d="M-12 -3 l20 -6 l-2 6 z M8 -9 l6 -4 M8 -9 l7 0" fill="#f59e42" stroke={OUT} strokeWidth="1.4" />}
        {snack === "seeds" && [[-8, -2], [-2, -4], [4, -2], [10, -4], [0, 0]].map(([x, y]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx="2" ry="3.4" fill="#4b3a33" transform={`rotate(${x * 4} ${x} ${y})`} />)}
      </g>
    </g>
  );
}

/** Floating glass pedestal for previews. */
export function Pedestal() {
  return (
    <g>
      <defs>
        <radialGradient id="ped-top" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stopColor="#ffffff" stopOpacity="0.95" /><stop offset="1" stopColor="#ece4f7" stopOpacity="0.9" /></radialGradient>
      </defs>
      <ellipse cx="150" cy="272" rx="94" ry="14" fill="#3a2a40" opacity="0.08" />
      <path d="M58 262 v8 q92 26 184 0 v-8" fill="#e6dcf3" stroke="#ffffff" strokeWidth="1.5" />
      <ellipse cx="150" cy="262" rx="92" ry="20" fill="url(#ped-top)" stroke="#ffffff" strokeWidth="2" />
      <ellipse cx="150" cy="262" rx="70" ry="13" fill="none" stroke="#f4a7c0" strokeOpacity="0.35" strokeWidth="2" />
    </g>
  );
}
