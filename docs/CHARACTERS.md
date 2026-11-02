# Characters

Ten selectable characters, cosmetic only (they never affect scoring):

| Animal collection | Pop-culture collection (fan-inspired) |
|---|---|
| Bunny · Cat · Little Elephant · Pink Pig · White Hamster · Brown Hamster | Satoru Gojo · Yuji Itadori · Ichigo Kurosaki · Helly R. |

## What ships today

- **Layered 2D SVG characters** (`src/components/avatars/sprites.tsx`): original illustrations with a shared outline,
  soft radial shading, glossy eyes and blush, drawn in a 200×200 box with feet on y=190. Every moving part (head, face,
  eyes, mouths, ears, arms, legs, tail, trunk segments, cheeks, nose and props) is its own `<g>`, so it can be posed.
- **One art source**: the static portraits (`CharacterSvg`, used in nav, lists and leaderboards) render the same rigs
  with a still pose per mood, so thumbnails always match the animated companion.
- **No external asset files**, no WebGL and no animation libraries. Three.js was removed.

The fan-inspired characters use generic traits (hair colour and shape, a blindfold, outfit colours, a stylised sword) in an
original chibi style. They are **not** official artwork, and the selection screen labels them "Fan-inspired · not official artwork".

## How the companions behave

| Piece | File | Job |
|---|---|---|
| Behaviour config | `src/lib/avatars/behaviors.ts` | Per-character personality, move style, speed, idle and study pools, celebration, reactions, speech lines, speech cooldown |
| Action clips | `src/lib/avatars/actions.ts` | Procedural actions (`hop`, `catStretch`, `pawTap`, `trunkRead`, `nibbleSeed`, `typeLaptop`, `swordFlourish`…); sequences chain with `>` |
| State machine | `src/lib/avatars/controller.ts` | idle → lookAround / walk / sit / play / interact / study / sleep / celebrate / levelUp → returnToIdle; frame-rate-independent smoothing |
| 2D rig maths | `src/lib/avatars/rig2d.ts` | Pivots per species; turns a pose into SVG transforms and opacities (pure, unit-tested) |
| Shared loop | `src/lib/avatars/ticker.ts` | One `requestAnimationFrame` loop for every companion; stops when none are visible |
| Renderer | `src/components/avatars/avatar-2d.tsx` | Writes transforms straight to the SVG parts each frame (no React re-renders) |
| Scene + stage | `room-2d.tsx`, `avatar-stage.tsx` | Illustrated study corner or glass pedestal, speech bubbles, +XP floats, action menu, pause when off-screen or hidden |
| Events | `src/lib/avatars/events.ts` | `emitAvatarEvent()` from real app events only |

Real events that move the companion: XP awarded, problem solved, challenge claimed, achievement unlocked, focus session start/end
(the companion walks to the desk with a book or laptop, then celebrates or stretches), level-up (sparkles and a toast naming
any cosmetic unlocked at that level), streak milestones. After three idle minutes it naps; nothing claims to know whether you
are studying. Reduced motion (app setting, OS setting, or "Animated companion" off) keeps poses and reactions but drops idle
wandering and runs at 10 fps.

The study corner has a desk with a laptop, notebook and lamp, a window that switches to night after 7pm, a shelf, a plant,
a rest cushion and a snack plate (seeds, a carrot or cookies depending on the character). Decor cosmetics add a mug, cactus,
books, poster, fairy lights, rug, a bigger plant and two wallpapers.

To add an action: write a clip in `actions.ts` (and a new pose channel in `types.ts` plus its prop in `sprites.tsx` if it
needs one), then reference it in a character's pools in `behaviors.ts`. `rig2d.test.ts` checks every clip on every character.

## Finished vs placeholder

All ten characters are finished, original vector illustrations, not placeholders. They are hand-coded SVG, so they are
deliberately simple shapes compared with painted game art. If you want richer illustration, commission an illustrator to
redraw each character **as layered SVG using the same part names and pivots** (see `SPECS` in `rig2d.ts`); the animation
system then works unchanged.

## Intellectual property

Gojo and Yuji (Jujutsu Kaisen), Ichigo (Bleach) and Helly R. (Severance) are owned by their respective rights holders.
Fan-inspired depictions in a private, non-commercial app for two people are a different risk profile from public or monetised
distribution. **Before making Studyverse public or charging for it**, either obtain a licence for these characters or replace them
with original characters: change the entry in `src/lib/characters.ts`, its rig in `sprites.tsx` and its behaviour config.

Display names, taglines and personality text come from the `avatars` table (seeded from `content/catalog.ts`).
