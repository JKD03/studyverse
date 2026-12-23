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

The pack's largest drawings are 64px pixel art with 6-12 drawings per move. `scripts/build-pets.py` uses them as the
poses, markings and colours, and redraws every frame from the **64px side-view ("scroller") sheets with outline**
(`_lit`, then `_shine` over it):

- **Fur** (`scripts/pet_fur.py`). Thousands of tapered hairs per frame, each coloured by the drawing at its root, lying away
  from the face and down the body and sticking out past the edge. Hairs keep their identity and ride along with the head and
  body, so the coat moves with the pet instead of flickering. Each pet's coat is a line in `COATS`: hair length, stiffness,
  and which colours are outlines or stay bare (noses, inner ears, beaks, feet). The hedgehog has spines; the frog has
  dappled skin and the turtle skin and a plated shell.
- **Eyes** are glossy when open. Sleeping pets get closed lids, because the pack only leaves slits of a pixel or two.
- **In-between frames.** Each drawing gets one, made by moving both neighbours half way and blending their shapes. Where a
  pet turns or spins too far to follow, the original drawing is held instead.
- **A soft contact shadow** at the pack's 20%.

It writes three files per pet to `public/pets/`: `<id>.webp` (324px frames), `<id>-small.webp` (162px frames, for pets shown
at 80px or less) and `<id>-still.webp` (four portrait frames, so a list of faces never loads a whole sheet). Sheets are 16
columns x 7 rows, one row per animation and side that the site plays, and every frame has 4 units of room around the pack's
64 for fur to stick out. While a sheet downloads, `useSheet` shows the pet's portrait.

`src/lib/pet-sprites.ts` holds the measurements, in the pack's 64px units: rows, how many frames were drawn, the ground line,
the area each pet covers and where its head is in each drawing (so accessories move with it). Moves keep the pack's timing;
only sleep is slowed, to a calm breath. `npm test` checks the files against it.

To rebuild (about five minutes; needs Python with numpy, scipy, opencv-python and pillow, and the unzipped pack). Add
`--only cat,fox` to redo just those pets:

```bash
python scripts/build-pets.py path/to/free_pets_pack_frakassets
```

## How they move

Everything a pet does is one of its own sheet rows; nothing is drawn or tweened on top of it in the browser.

| Piece | File | Job |
|---|---|---|
| Sprite | `src/components/characters/pet-sprite.tsx` | Draws one row, stepping through its frames with a CSS animation (`.sv-sheet`, `steps(n)`); still frames for portraits; accessories follow the head per frame |
| Routine | `src/components/characters/pet-routine.ts` | `usePet`: idles facing you; every 4–8s maybe a happy wiggle, a look left or right (its side idle), or a nap; `xp()`, `celebrate()` (milestones only), `greet()` (tap/hover), `walk(side)` |
| Floating pet | `src/components/avatars/pet.tsx` | Lives along the bottom-right edge; walks up and down it (side walk row, facing the way it goes), reacts to XP and milestones, never takes orders |
| Study corner | `src/components/avatars/avatar-stage.tsx` | Pedestal or room; walks between spots, sits at the desk in focus sessions, naps on the cushion on breaks |
| Voices | `src/lib/avatars/behaviors.ts` | Personality line and speech bubbles per pet |

Reduced motion (or "Idle animation" off) holds every pet on its first idle frame.

## Adding or swapping a pet

1. Add it to `PETS` in `scripts/build-pets.py` and `COATS` in `scripts/pet_fur.py`, run the script, and add its entry to `src/lib/pet-sprites.ts`.
2. Add it to `CHARACTERS` in `src/lib/characters.ts`, `BEHAVIORS` in `src/lib/avatars/behaviors.ts` and `avatars` in
   `content/catalog.ts`, then run `npm run seed:generate`.
3. A database migration adds the catalogue row for live databases (see `supabase/migrations/*_pixel_pets.sql`).
