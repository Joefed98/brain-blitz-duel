/**
 * The small motif beside a game's name in the header (the header build, 30 Nov 2026): 14 px, one image a game. Today it is the game's
 * tile scene (`tileSceneUrl`, the picture the Games page shows); stage 12's per-game motifs go in `MOTIFS` and win over it. A game with
 * neither shows its name alone.
 */
import { tileSceneUrl } from "@/components/app/GameIcon";
import type { PuzzleType } from "@/lib/duel/types";

/** Stage 12 fills this: a game's own motif image URL. Empty on purpose. */
export const MOTIFS: Partial<Record<PuzzleType, string>> = {};

export function motifSrc(type: string | undefined): string | null {
  if (!type) return null;
  return MOTIFS[type as PuzzleType] ?? tileSceneUrl(type);
}
