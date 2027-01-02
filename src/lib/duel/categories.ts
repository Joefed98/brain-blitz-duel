import type { PuzzleCategory } from "./types";

export const CATEGORY_ORDER: readonly PuzzleCategory[] = [
  "logic",
  "pattern",
  "speed",
  "attention",
  "word",
  "number",
  "arcade",
];
export const STANDARD_CATEGORIES: readonly PuzzleCategory[] = [
  "logic",
  "pattern",
  "speed",
  "attention",
  "word",
  "arcade",
];
/** A new challenge's "Mixed" and "Puzzles only": every category, Number with the rest (Joe, 2 Jan 2027). STANDARD_CATEGORIES stays
 *  what an older room with no stored choice falls back to. */
export const MIXED_CATEGORIES: readonly PuzzleCategory[] = CATEGORY_ORDER;
export const PUZZLE_CATEGORIES = MIXED_CATEGORIES.filter((category) => category !== "arcade");

export function normaliseCategories(value: unknown): PuzzleCategory[] {
  if (!Array.isArray(value)) return [...STANDARD_CATEGORIES];
  // Unknown names (such as "memory", deleted on 14 Oct 2026) in older settings are dropped.
  const chosen = CATEGORY_ORDER.filter((category) => value.includes(category));
  return chosen.length ? chosen : [...STANDARD_CATEGORIES];
}
