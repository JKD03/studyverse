import { characterById, type CharacterDef, type Mood } from "@/lib/characters";
import { cn } from "@/components/ui/primitives";

/**
 * Original 2D character illustrations (and the universal fallback for 3D).
 * Pure SVG: no network requests, works everywhere, scales crisply.
 */
export function CharacterSvg({
  id, size = 96, mood = "idle", accessory, tint, animated = false, className, title,
}: {
  id: string | null | undefined;
  size?: number;
  mood?: Mood;
  accessory?: string | null;
  tint?: string | null;
  animated?: boolean;
  className?: string;
  title?: string;
}) {
  const c = characterById(id);
  // Deterministic id: identical gradients may safely share an id.
  const uid = `${c.id}-${(tint ?? "none").replace(/[^a-z0-9]/gi, "")}`;
  return (
    <svg
      viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={title ?? c.name}
      className={cn("shrink-0 overflow-visible", animated && "animate-bob", className)}
    >
      <defs>
        <radialGradient id={`bg-${uid}`} cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor={tint ?? "#ffffff"} stopOpacity={tint ? 0.95 : 0} />
          <stop offset="100%" stopColor={tint ?? "#ffffff"} stopOpacity={tint ? 0.55 : 0} />
        </radialGradient>
      </defs>
      {tint && <circle cx="60" cy="62" r="56" fill={`url(#bg-${uid})`} />}
      <ellipse cx="60" cy="114" rx="30" ry="4" fill="#2d2433" opacity="0.08" />
      {accessory === "halo" && <Halo />}
      {c.species === "human" ? <Human c={c} mood={mood} /> : <Animal c={c} mood={mood} />}
      {accessory && <Accessory kind={accessory} human={c.species === "human"} />}
    </svg>
  );
}

function Eyes({ mood, color, y = 58, dx = 11 }: { mood: Mood; color: string; y?: number; dx?: number }) {
  const xs = [60 - dx, 60 + dx];
  if (mood === "happy" || mood === "cheer") {
    return <>{xs.map((x) => <path key={x} d={`M${x - 4} ${y + 1} q4 -5 8 0`} stroke={color} strokeWidth="2.4" fill="none" strokeLinecap="round" />)}</>;
  }
  if (mood === "sleepy") {
    return <>{xs.map((x) => <path key={x} d={`M${x - 4} ${y} h8`} stroke={color} strokeWidth="2.4" strokeLinecap="round" />)}</>;
  }
  return (
    <>
      {xs.map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx="3.4" ry={mood === "focus" ? 3 : 3.8} fill={color} />
          <circle cx={x + 1.2} cy={y - 1.3} r="1.1" fill="#fff" />
        </g>
      ))}
    </>
  );
}

function Mouth({ mood, color, y = 67 }: { mood: Mood; color: string; y?: number }) {
  if (mood === "cheer") return <path d={`M55 ${y - 1} q5 7 10 0 z`} fill={color} opacity="0.85" />;
  if (mood === "focus") return <path d={`M57 ${y} h6`} stroke={color} strokeWidth="2" strokeLinecap="round" />;
  return <path d={`M56 ${y - 1} q4 4 8 0`} stroke={color} strokeWidth="2" fill="none" strokeLinecap="round" />;
}

function Cheeks({ color, y = 66, dx = 19 }: { color: string; y?: number; dx?: number }) {
  return (
    <>
      <ellipse cx={60 - dx} cy={y} rx="5" ry="3.2" fill={color} opacity="0.55" />
      <ellipse cx={60 + dx} cy={y} rx="5" ry="3.2" fill={color} opacity="0.55" />
    </>
  );
}

function Animal({ c, mood }: { c: CharacterDef; mood: Mood }) {
  const { body, accent, cheek, eye, belly } = c.colors;
  const outline = { stroke: "#2d2433", strokeOpacity: 0.12, strokeWidth: 1.2 };
  return (
    <g>
      {/* ears / behind-head parts */}
      {c.species === "bunny" && (
        <g {...outline}>
          <ellipse cx="46" cy="24" rx="7.5" ry="21" fill={body} transform="rotate(-8 46 24)" />
          <ellipse cx="74" cy="24" rx="7.5" ry="21" fill={body} transform="rotate(8 74 24)" />
          <ellipse cx="46" cy="26" rx="3.6" ry="14" fill={accent} transform="rotate(-8 46 26)" stroke="none" />
          <ellipse cx="74" cy="26" rx="3.6" ry="14" fill={accent} transform="rotate(8 74 26)" stroke="none" />
        </g>
      )}
      {c.species === "cat" && (
        <g {...outline}>
          <path d="M33 46 L37 17 L58 33 Z" fill={body} strokeLinejoin="round" />
          <path d="M87 46 L83 17 L62 33 Z" fill={body} strokeLinejoin="round" />
          <path d="M38 38 L40 24 L51 32 Z" fill={accent} stroke="none" />
          <path d="M82 38 L80 24 L69 32 Z" fill={accent} stroke="none" />
        </g>
      )}
      {c.species === "elephant" && (
        <g {...outline}>
          <ellipse cx="28" cy="58" rx="17" ry="20" fill={accent} />
          <ellipse cx="92" cy="58" rx="17" ry="20" fill={accent} />
          <ellipse cx="29" cy="58" rx="10" ry="13" fill={cheek} opacity="0.45" stroke="none" />
          <ellipse cx="91" cy="58" rx="10" ry="13" fill={cheek} opacity="0.45" stroke="none" />
        </g>
      )}
      {c.species === "pig" && (
        <g {...outline}>
          <path d="M36 40 L39 22 L54 32 Z" fill={accent} strokeLinejoin="round" />
          <path d="M84 40 L81 22 L66 32 Z" fill={accent} strokeLinejoin="round" />
        </g>
      )}
      {c.species === "hamster" && (
        <g {...outline}>
          <circle cx="38" cy="34" r="8.5" fill={body} />
          <circle cx="82" cy="34" r="8.5" fill={body} />
          <circle cx="38" cy="34" r="4.5" fill={accent} stroke="none" />
          <circle cx="82" cy="34" r="4.5" fill={accent} stroke="none" />
        </g>
      )}

      {/* body */}
      <ellipse cx="60" cy="94" rx="25" ry="19" fill={body} {...outline} />
      {c.species === "hamster" && <ellipse cx="60" cy="97" rx="15" ry="12" fill={belly ?? "#fff"} />}
      <ellipse cx="48" cy="108" rx="7" ry="4" fill={body} {...outline} />
      <ellipse cx="72" cy="108" rx="7" ry="4" fill={body} {...outline} />

      {/* head */}
      {c.species === "hamster" ? (
        <path d="M30 62 q-6 -30 30 -32 q36 2 30 32 q6 20 -30 22 q-36 -2 -30 -22 z" fill={body} {...outline} />
      ) : (
        <circle cx="60" cy="58" r="29" fill={body} {...outline} />
      )}

      {c.species === "cat" && (
        <g stroke={accent} strokeWidth="2.4" strokeLinecap="round">
          <path d="M60 31 v7" /><path d="M53 32 l2 6" /><path d="M67 32 l-2 6" />
        </g>
      )}

      <Eyes mood={mood} color={eye} />
      <Cheeks color={cheek} />

      {c.species === "pig" ? (
        <g>
          <ellipse cx="60" cy="68" rx="10" ry="7" fill={accent} {...outline} />
          <ellipse cx="56.5" cy="68" rx="1.8" ry="2.6" fill={eye} opacity="0.7" />
          <ellipse cx="63.5" cy="68" rx="1.8" ry="2.6" fill={eye} opacity="0.7" />
        </g>
      ) : c.species === "elephant" ? (
        <path d="M54 63 q-2 18 4 26 q2 4 6 1 q-4 -8 -2 -27 z" fill={body} {...outline} />
      ) : (
        <Mouth mood={mood} color={eye} />
      )}
      {c.species === "cat" && (
        <g stroke={eye} strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round">
          <path d="M34 64 h-9" /><path d="M34 68 l-8 2" /><path d="M86 64 h9" /><path d="M86 68 l8 2" />
        </g>
      )}
      {c.species === "hamster" && (
        <>
          <ellipse cx="50" cy="84" rx="4" ry="3" fill={c.colors.accent} />
          <ellipse cx="70" cy="84" rx="4" ry="3" fill={c.colors.accent} />
        </>
      )}
    </g>
  );
}

function Human({ c, mood }: { c: CharacterDef; mood: Mood }) {
  const { body: skin, hair = "#333", accent, eye, cheek } = c.colors;
  const outline = { stroke: "#2d2433", strokeOpacity: 0.14, strokeWidth: 1.2 };
  return (
    <g>
      {c.hair === "helly" && (
        <path d="M30 58 q-6 -34 30 -36 q36 2 30 36 q4 26 -4 44 q-8 -6 -10 -20 l-32 0 q-2 14 -10 20 q-8 -18 -4 -44 z" fill={hair} {...outline} />
      )}

      {/* outfit */}
      <path d="M28 118 q0 -34 32 -38 q32 4 32 38 z" fill={accent} {...outline} />
      {c.hair === "ichigo" && <path d="M50 81 L60 100 L70 81" fill="none" stroke="#f4f1ea" strokeWidth="5" strokeLinejoin="round" />}
      {c.hair === "yuji" && <path d="M40 86 q20 10 40 0" fill="none" stroke="#c94d5c" strokeWidth="4" strokeLinecap="round" />}
      {c.hair === "gojo" && <path d="M46 80 q14 8 28 0 v6 q-14 7 -28 0 z" fill={accent} stroke="#ffffff" strokeOpacity="0.15" />}
      {c.hair === "helly" && <path d="M48 81 l12 9 l12 -9" fill="none" stroke="#f6f2ea" strokeWidth="4" strokeLinejoin="round" />}

      {/* neck + head */}
      <rect x="54" y="74" width="12" height="9" rx="4" fill={skin} />
      <circle cx="60" cy="56" r="27" fill={skin} {...outline} />

      {/* hair front */}
      {c.hair === "gojo" && (
        <path d="M31 54 q-4 -24 14 -30 l-3 -9 l11 6 l5 -11 l6 10 l9 -9 l1 11 l11 -3 l-4 9 q11 9 6 28 q-5 -13 -16 -16 l-4 6 l-3 -8 q-10 -2 -18 4 l-1 -6 q-8 6 -14 18 z" fill={hair} {...outline} />
      )}
      {c.hair === "yuji" && (
        <>
          <path d="M32 50 q-2 -22 18 -26 l-2 -7 l9 5 l4 -9 l5 9 l8 -7 l0 9 l9 -1 l-3 7 q10 8 6 22 q-4 -10 -14 -12 q-14 -6 -30 6 z" fill={hair} {...outline} />
          <path d="M33 50 q14 -10 28 -9" stroke="#7a4a3a" strokeOpacity="0.5" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </>
      )}
      {c.hair === "ichigo" && (
        <path d="M30 56 q-6 -22 10 -30 l-6 -8 l12 4 l2 -12 l8 10 l6 -12 l5 12 l9 -9 l0 12 l12 -4 l-5 10 q12 10 4 30 q-3 -12 -12 -16 l-2 7 l-5 -9 l-6 7 l-3 -9 l-6 8 l-2 -8 q-10 4 -16 18 z" fill={hair} {...outline} />
      )}
      {c.hair === "helly" && (
        <path d="M33 52 q0 -26 27 -27 q27 1 27 27 q-10 -12 -22 -13 q-4 6 -16 8 q-10 1 -16 5 z" fill={hair} {...outline} />
      )}

      {/* face */}
      {c.hair === "gojo" ? (
        <rect x="33" y="50" width="54" height="11" rx="4" fill="#15181f" />
      ) : (
        <>
          {c.hair === "ichigo" && (
            <g stroke={hair} strokeWidth="2.2" strokeLinecap="round">
              <path d="M45 50 l8 2" /><path d="M75 50 l-8 2" />
            </g>
          )}
          <Eyes mood={mood} color={eye} y={58} dx={10} />
        </>
      )}
      <Cheeks color={cheek} y={66} dx={17} />
      <Mouth mood={mood} color="#6b3b3b" y={69} />
      {c.hair === "yuji" && <path d="M41 62 q2 3 5 3" stroke="#c98a7a" strokeWidth="1.4" fill="none" />}
    </g>
  );
}

function Halo() {
  return <ellipse cx="60" cy="18" rx="18" ry="5" fill="none" stroke="#f6d98f" strokeWidth="3.5" opacity="0.95" />;
}

function Accessory({ kind, human }: { kind: string; human: boolean }) {
  const top = human ? 28 : 30;
  switch (kind) {
    case "bow":
      return (
        <g transform={`translate(80 ${top})`}>
          <path d="M0 0 l-11 -7 v14 z M0 0 l11 -7 v14 z" fill="#e2668e" stroke="#a83a62" strokeOpacity=".3" />
          <circle r="3.2" fill="#f4a7c0" />
        </g>
      );
    case "flower":
      return (
        <g transform={`translate(83 ${top + 4})`}>
          {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} rx="3.4" ry="6" cy="-5" fill="#fff" transform={`rotate(${a})`} stroke="#e1d2d8" />)}
          <circle r="3.4" fill="#f6d98f" />
        </g>
      );
    case "scarf":
      return (
        <g>
          <path d="M36 82 q24 12 48 0 l2 7 q-26 13 -52 0 z" fill="#b9a7f4" />
          <path d="M70 88 l6 16 l-8 1 l-4 -14 z" fill="#9d8cf0" />
        </g>
      );
    case "glasses":
      return (
        <g fill="none" stroke="#2d2433" strokeWidth="2">
          <circle cx="49" cy="58" r="7.5" /><circle cx="71" cy="58" r="7.5" /><path d="M56.5 58 h7" />
        </g>
      );
    case "headphones":
      return (
        <g>
          <path d="M31 58 q0 -34 29 -34 q29 0 29 34" fill="none" stroke="#7c68d8" strokeWidth="4.5" strokeLinecap="round" />
          <rect x="24" y="52" width="10" height="16" rx="5" fill="#7c68d8" />
          <rect x="86" y="52" width="10" height="16" rx="5" fill="#7c68d8" />
        </g>
      );
    case "party":
      return (
        <g transform={`translate(68 ${top - 18})`}>
          <path d="M0 0 l-10 20 h20 z" fill="#a7cdf4" stroke="#4a8fca" strokeOpacity=".4" />
          <path d="M-5 10 h10 M-7.5 15 h15" stroke="#f4a7c0" strokeWidth="2" />
          <circle r="3" fill="#f6d98f" />
        </g>
      );
    case "crown":
      return (
        <g transform={`translate(60 ${top - 10})`}>
          <path d="M-14 6 l3 -14 l7 8 l4 -12 l4 12 l7 -8 l3 14 z" fill="#f6d98f" stroke="#d9a02c" strokeWidth="1.2" strokeLinejoin="round" />
          <circle cx="0" cy="1" r="2" fill="#e2668e" />
        </g>
      );
    default:
      return null;
  }
}
