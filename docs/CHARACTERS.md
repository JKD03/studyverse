# Characters

Ten selectable pets, cosmetic only (they never affect scoring). They are the animals of the
[Frakassets Free Pets Pack](https://frakassets.itch.io/free-pets-pack), grouped as in the pack:

| Furry friends | Small pets | Critters |
|---|---|---|
| Cat · Puppy · Fox | Bunny · Hamster · Hedgehog · Piglet | Duckling · Frog · Turtle |

## Licence and credit

The sprites are **CC BY 4.0**: you may use and change them in any project, commercial or not, as long as you credit
"Frakassets". The credit is shown by `PetCredit` (`src/components/characters/pet-credit.tsx`) in the character picker
(`/characters`, onboarding, `/meet`) and in Settings → Companion, and in `public/pets/CREDITS.txt`. Keep it visible.

## The art

- `public/pets/<id>.png` is one finished sheet per pet, built from the pack's **64px side-view ("scroller") sheets
  with outline**: the contact shadow (at 20%), then `_lit`, then `_shine` over it, as the pack recommends.
- Each sheet is 12 columns × 16 rows of 64×64 frames: one row per animation and side (Happy, Idle, Sleep, Walk ×
  South/East/North/West). Rows have 6, 8 or 12 frames and play at **12 fps**, looping.
- `src/lib/pet-sprites.ts` is generated from the pack's JSON and the pixels: for each pet, the row and frame count of
  every animation it plays, the ground line (the pack's pivot), the area it covers (for framing portraits) and where
  its head is in each frame (so accessories move with it). Regenerate it if the art changes; `npm test` checks the
  sheets and rows.

## How they move

Everything a pet does is one of its own sheet rows. Nothing is drawn or tweened on top of the animal.

| Piece | File | Job |
|---|---|---|
| Sprite | `src/components/characters/pet-sprite.tsx` | Draws one row, stepping through its frames with a CSS animation (`.sv-sheet`, `steps(n)`), pixel-crisp; still frames for portraits; accessories follow the head per frame |
| Routine | `src/components/characters/pet-routine.ts` | `usePet`: idles facing you; every 4–8s maybe a happy wiggle, a look left or right (its side idle), or a nap; `xp()`, `celebrate()` (milestones only), `greet()` (tap/hover), `walk(side)` |
| Floating pet | `src/components/avatars/pet.tsx` | Lives along the bottom-right edge; walks up and down it (side walk row, facing the way it goes), reacts to XP and milestones, never takes orders |
| Study corner | `src/components/avatars/avatar-stage.tsx` | Pedestal or room; walks between spots, sits at the desk in focus sessions, naps on the cushion on breaks |
| Voices | `src/lib/avatars/behaviors.ts` | Personality line and speech bubbles per pet |

Reduced motion (or "Idle animation" off) holds every pet on its first idle frame.

## Adding or swapping a pet

1. Add its sheet as `public/pets/<id>.png` (same layout) and its entry to `src/lib/pet-sprites.ts`.
2. Add it to `CHARACTERS` in `src/lib/characters.ts`, `BEHAVIORS` in `src/lib/avatars/behaviors.ts` and `avatars` in
   `content/catalog.ts`, then run `npm run seed:generate`.
3. A database migration adds the catalogue row for live databases (see `supabase/migrations/*_pixel_pets.sql`).
