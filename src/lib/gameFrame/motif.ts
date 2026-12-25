/**
 * Game motifs (stage 12, PR 1): one solid silhouette a game (set B, docs/design/game-motifs/), drawn by GameMotif
 * (src/design/components/GameMotif.tsx) in the game's family colour, `--jz-motif-<family>` (tokens.css: the family colour
 * on dark and on every game screen, a deeper ink of the same hue on light pages). A game's family is its puzzle category
 * or, for an arcade game, its arcade group (arcadeGroups.ts). The header's small motif (FrameLabel) reads this too; a game
 * with no motif (none today among active games) falls back to its tile scene there.
 */
import { tileSceneUrl } from "@/components/app/GameIcon";
import { arcadeGroupOf, type ArcadeGroup } from "@/lib/duel/arcadeGroups";
import { PUZZLE_CATALOGUE } from "@/lib/duel/catalogue";
import type { PuzzleCategory } from "@/lib/duel/types";
import { MOTIF_PARTS, type MotifKey } from "@/design/game-motifs/motifs.data";

/** The twelve families a motif is coloured by: the six puzzle categories and the six arcade groups. */
export type MotifFamily = Exclude<PuzzleCategory, "arcade"> | ArcadeGroup;

export const MOTIF_FAMILIES: readonly MotifFamily[] = [
  "word",
  "number",
  "speed",
  "attention",
  "pattern",
  "logic",
  "retro",
  "action",
  "sports",
  "cards",
  "strategy",
  "joulz",
];

export function hasMotif(type: string | undefined): type is MotifKey {
  return Boolean(type) && Object.prototype.hasOwnProperty.call(MOTIF_PARTS, type as string);
}

/** A game's motif family: its category, or its arcade group; null for an id the catalogue lacks or an arcade game in no group. */
export function motifFamily(type: string | undefined): MotifFamily | null {
  if (!type) return null;
  const info = (PUZZLE_CATALOGUE as Record<string, { category: PuzzleCategory } | undefined>)[type];
  if (!info) return null;
  if (info.category !== "arcade") return info.category;
  return arcadeGroupOf(type);
}

/** The CSS colour a game's motif is drawn in. */
export function motifColour(type: string | undefined): string {
  const family = motifFamily(type);
  return family ? `var(--jz-motif-${family})` : "currentColor";
}

/** The header's fallback picture for a game with no motif (its tile scene); null when it has a motif or neither. */
export function motifFallbackSrc(type: string | undefined): string | null {
  if (!type || hasMotif(type)) return null;
  return tileSceneUrl(type);
}
