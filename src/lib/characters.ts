/**
 * Character asset registry. Each character is rendered from data:
 *  - `svg`: the 2D illustration recipe (always available; used as the fallback).
 *  - `model`: "procedural" builds an original low-poly model in Three.js;
 *    set { kind: "gltf", url: "/models/<id>.glb" } to use a licensed GLB instead.
 *
 * To replace a placeholder with a licensed model, drop an optimised GLB (Draco/Meshopt,
 * ≤ 1.5 MB, textures ≤ 1024px) in /public/models and update `model` below. See docs/CHARACTERS.md.
 */

export type Species = "bunny" | "cat" | "elephant" | "pig" | "hamster" | "human";
export type HairStyle = "gojo" | "yuji" | "ichigo" | "helly";

export interface CharacterDef {
  id: string;
  name: string;
  collection: "animal" | "popculture";
  species: Species;
  hair?: HairStyle;
  colors: { body: string; accent: string; cheek: string; eye: string; hair?: string; belly?: string };
  model: { kind: "procedural" } | { kind: "gltf"; url: string; scale?: number };
  credit?: string;
}

export const CHARACTERS: CharacterDef[] = [
  { id: "bunny", name: "Bunny", collection: "animal", species: "bunny", colors: { body: "#fbe7ef", accent: "#f4a7c0", cheek: "#f29bb4", eye: "#3b2f3a" }, model: { kind: "procedural" } },
  { id: "cat", name: "Cat", collection: "animal", species: "cat", colors: { body: "#f6d9b8", accent: "#e9a86f", cheek: "#f4b1a7", eye: "#2e2a2a" }, model: { kind: "procedural" } },
  { id: "elephant", name: "Little Elephant", collection: "animal", species: "elephant", colors: { body: "#cfd6e6", accent: "#b2bcd6", cheek: "#f2b8c6", eye: "#2c2f3a" }, model: { kind: "procedural" } },
  { id: "pig", name: "Pink Pig", collection: "animal", species: "pig", colors: { body: "#f9c9d6", accent: "#f29bb4", cheek: "#ef8fab", eye: "#3a2a30" }, model: { kind: "procedural" } },
  { id: "hamster_white", name: "White Hamster", collection: "animal", species: "hamster", colors: { body: "#fbf6f0", accent: "#f3c9d3", cheek: "#f6b3c3", eye: "#2d2729", belly: "#ffffff" }, model: { kind: "procedural" } },
  { id: "hamster_brown", name: "Brown Hamster", collection: "animal", species: "hamster", colors: { body: "#d9b38c", accent: "#efc9b0", cheek: "#eba48f", eye: "#2b2320", belly: "#f5e6d3" }, model: { kind: "procedural" } },
  { id: "gojo", name: "Satoru Gojo", collection: "popculture", species: "human", hair: "gojo", colors: { body: "#fbe3d0", hair: "#f1f4fb", accent: "#1f2433", eye: "#7fc8f8", cheek: "#f4b6b6" }, model: { kind: "procedural" }, credit: "Inspired by Jujutsu Kaisen" },
  { id: "yuji", name: "Yuji Itadori", collection: "popculture", species: "human", hair: "yuji", colors: { body: "#f6d3b5", hair: "#f29fb0", accent: "#2b2f45", eye: "#5a3b2e", cheek: "#f1a9a0" }, model: { kind: "procedural" }, credit: "Inspired by Jujutsu Kaisen" },
  { id: "ichigo", name: "Ichigo Kurosaki", collection: "popculture", species: "human", hair: "ichigo", colors: { body: "#f6d3b5", hair: "#f59e42", accent: "#1d1d24", eye: "#6b4a2b", cheek: "#efa99a" }, model: { kind: "procedural" }, credit: "Inspired by Bleach" },
  { id: "helly", name: "Helly R.", collection: "popculture", species: "human", hair: "helly", colors: { body: "#f7dcc8", hair: "#b8432f", accent: "#2f5a63", eye: "#4a5b3a", cheek: "#efb0a0" }, model: { kind: "procedural" }, credit: "Inspired by Severance" },
];

export const characterById = (id: string | null | undefined): CharacterDef =>
  CHARACTERS.find((c) => c.id === id) ?? CHARACTERS[0];

export type Mood = "idle" | "happy" | "focus" | "sleepy" | "cheer";
