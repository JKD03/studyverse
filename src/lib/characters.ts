/**
 * Character registry: the ten pets of the Frakassets Free Pets Pack (CC BY 4.0, credit "Frakassets").
 * Each one animates from its own sprite sheet in public/pets/<id>.webp (idle, walk, happy and sleep,
 * from the front and both sides; measured in src/lib/pet-sprites.ts) and has a voice in
 * src/lib/avatars/behaviors.ts. Catalogue rows (name, tagline, personality) live in content/catalog.ts.
 * See docs/CHARACTERS.md.
 */

export type Collection = "furry" | "small" | "critter";

export interface CharacterDef {
  id: string;
  name: string;
  collection: Collection;
  /** Main body colour and a lighter companion, for tints and backdrops. */
  colors: { body: string; accent: string };
}

export const COLLECTIONS: { id: Collection; label: string }[] = [
  { id: "furry", label: "Furry friends" },
  { id: "small", label: "Small pets" },
  { id: "critter", label: "Critters" },
];

export const CHARACTERS: CharacterDef[] = [
  { id: "cat", name: "Cat", collection: "furry", colors: { body: "#f0913a", accent: "#ffe2b8" } },
  { id: "puppy", name: "Puppy", collection: "furry", colors: { body: "#d9963f", accent: "#fbe7c6" } },
  { id: "fox", name: "Fox", collection: "furry", colors: { body: "#d9582a", accent: "#ffe0cc" } },
  { id: "bunny", name: "Bunny", collection: "small", colors: { body: "#f1eef6", accent: "#f7c3d4" } },
  { id: "hamster", name: "Hamster", collection: "small", colors: { body: "#e8b268", accent: "#fbeed8" } },
  { id: "hedgehog", name: "Hedgehog", collection: "small", colors: { body: "#7d5a3c", accent: "#efd9bf" } },
  { id: "piglet", name: "Piglet", collection: "small", colors: { body: "#f4a9bd", accent: "#fde0e8" } },
  { id: "duckling", name: "Duckling", collection: "critter", colors: { body: "#f6cf3a", accent: "#fff1b0" } },
  { id: "frog", name: "Frog", collection: "critter", colors: { body: "#5fb848", accent: "#e1f4d2" } },
  { id: "turtle", name: "Turtle", collection: "critter", colors: { body: "#4f9d4a", accent: "#dcefc9" } },
];

export const characterById = (id: string | null | undefined): CharacterDef =>
  CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];

export type Mood = "idle" | "happy" | "focus" | "sleepy" | "cheer";
