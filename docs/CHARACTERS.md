# Characters

Ten selectable characters, cosmetic only (they never affect scoring):

| Animal collection | Pop-culture collection (fan-inspired) |
|---|---|
| Bunny · Cat · Little Elephant · Pink Pig · White Hamster · Brown Hamster | Satoru Gojo · Yuji Itadori · Ichigo Kurosaki · Helly R. |

## What ships today

- **2D**: original SVG illustrations drawn in code (`src/components/characters/character-svg.tsx`) with moods
  (idle, happy, focus, sleepy, cheer) used for reactions across the app, plus unlockable accessories and backdrops.
- **3D**: original *procedural* low-poly models built from primitives in Three.js (`character-3d.tsx`) with idle bobbing and
  pointer-follow. These are stylised placeholders, not imported model files. They're lazy-loaded, and the 2D version shows
  while loading, on unsupported devices, with reduced motion, or if anything fails.
- **No external asset files** are referenced, so there are no broken image or model links.

The franchise-inspired characters use generic traits (hair colour/shape, a blindfold, outfit colours) in an original chibi style.
They are **not** official artwork, and the selection screen labels them "Fan-inspired · not official artwork".

## Intellectual property

Gojo and Yuji (Jujutsu Kaisen), Ichigo (Bleach) and Helly R. (Severance) are owned by their respective rights holders.
Fan-inspired depictions in a private, non-commercial app for two people are a different risk profile from public or monetised
distribution. **Before making Studyverse public or charging for it**, either obtain a licence for these characters or replace them
with original characters — the registry makes that a data change.

## The asset registry

`src/lib/characters.ts` is the single source of truth:

```ts
{ id: "gojo", name: "Satoru Gojo", collection: "popculture", species: "human", hair: "gojo",
  colors: { … }, model: { kind: "procedural" }, credit: "Inspired by Jujutsu Kaisen" }
```

Display names, taglines and personality text come from the `avatars` table (seeded from `content/catalog.ts`).

## Replacing a placeholder with a licensed 3D model

1. Obtain the model with a licence that covers your use (web distribution, modification, commercial if applicable). Keep the licence text.
2. Export **glTF binary (.glb)**, Y-up, roughly 2 units tall, origin at the feet, facing +Z.
3. Optimise: ≤ 15k triangles, textures ≤ 1024 px (WebP/KTX2), Draco or Meshopt compression — e.g.
   `npx @gltf-transform/cli optimize in.glb out.glb --compress draco --texture-compress webp --texture-size 1024`.
   Target **≤ 1.5 MB** per character.
4. Put it at `public/models/<id>.glb`.
5. Update the registry entry: `model: { kind: "gltf", url: "/models/<id>.glb", scale: 1 }`.
   (Draco-compressed files also need `DRACOLoader` wired into `GltfModel`.)
6. Update `attribution` for the avatar in `content/catalog.ts`, run `npm run seed:generate`, and re-apply the seed.
7. Check the character page on a low-end laptop and a phone; confirm the 2D fallback still appears with 3D disabled in Settings.

The 2D SVG remains the fallback and the portrait used in lists, so update `character-svg.tsx` too if the look changes significantly.
