/**
 * The Attention redesign (14 Dec 2026, Joe's signed-off gallery, draft #719, docs/mockups/attention-galleries/): the
 * rule changes it brings, each one stamp above what the game dealt before. Every older stamp deals, grades and reads
 * exactly as before (attention-redesign-check replays the base tree's deals and grades,
 * scripts/fixtures/attention-redesign-legacy.json.gz).
 *
 *   - Matchmaker `pairRev 5` (PAIR_REV_PREVIEW): the board shows face up for its first PAIR_PREVIEW_MS (3 s) of the
 *     round clock, then turns over; taps wait for the turn. The round clock never stops, so the speed's full-by and the
 *     gold pair's window are each PAIR_PREVIEW_MS later. The flip list, the replay and every other rule are pairRev 4's.
 *
 * Checks written for the stamps before pin new deals to them with `pinPreAttentionRedesign(true)`. Shared by phone and
 * server, pure.
 */
import { pairPlay } from "./attentionPlay/matchmaker";
import { dealPinned, setDealPin } from "./dealEra";
import type { PairPuzzleData } from "./types";

/** Matchmaker's stamp before the redesign (the Attention overhaul's clear palette). */
export const PAIR_REV_BEFORE_PREVIEW = 4;
/** Matchmaker: the 3 s face-up preview. */
export const PAIR_REV_PREVIEW = 5;
/** How long the board shows face up at the round's start (ms on the round clock). */
export const PAIR_PREVIEW_MS = 3_000;

/** Checks written for the stamps before the redesign deal them; returns the previous setting. */
export function pinPreAttentionRedesign(on: boolean): boolean {
  return setDealPin("preAttentionRedesign", on);
}

const typed = <T extends { type: string }>(puzzle: unknown, type: T["type"]): T | null => {
  const p = puzzle as T | null;
  return p && typeof p === "object" && p.type === type ? p : null;
};

/** Matchmaker's face-up preview at the round's start (ms; 0 before pairRev 5; a level's own, stored, from pairRev 6). */
export function pairPreviewMs(puzzle: unknown): number {
  const play = pairPlay(puzzle);
  if (play) return play.previewMs;
  return (typed<PairPuzzleData>(puzzle, "pairmatch")?.pairRev ?? 0) >= PAIR_REV_PREVIEW ? PAIR_PREVIEW_MS : 0;
}

/**
 * The deal layer (last in DEAL_LAYERS): each game one stamp up, only over the stamp it was dealt today, so checks that
 * deal older eras keep them; any other game, or with the pin, unchanged. Level deals keep the Normal deal's stamps
 * (attentionLevels.server.ts), so a level board carries the same stamp.
 */
export function dealAttentionRedesign<T extends { type: string }>(puzzle: T): T {
  if (dealPinned("preAttentionRedesign")) return puzzle;
  const pair = typed<PairPuzzleData>(puzzle, "pairmatch");
  if (pair && pair.pairRev === PAIR_REV_BEFORE_PREVIEW) return { ...pair, pairRev: PAIR_REV_PREVIEW } as unknown as T;
  return puzzle;
}
