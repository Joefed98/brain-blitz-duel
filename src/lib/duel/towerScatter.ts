/**
 * Hanoi's scattered start (the Logic redesign, Joe's option A, 14 Dec 2026; docs/mockups/logic-galleries/README.md,
 * Round 1 row 13 and "Hanoi option A needs 4 posts"): `towerRev 2`. Every ring starts scattered over the three plain
 * posts, none on the gold post, and the whole tower goes onto the gold post. Four posts at every level (with three a
 * start with nothing on gold needs 256 to 4,095 moves). The rings per level are today's: Easy 7, Normal 9, Hard 10,
 * Expert 12; each deal's par is its exact fewest moves (towerScatterSolve.ts: a full search for up to ten rings, a
 * banked full search for twelve). The clock, the scoring standard's shape and depthRev 3's unfinished credit (the
 * solver-distance share) are unchanged.
 *
 * The deal layer (generate.server.ts DEAL_LAYERS, `towerScatter`) re-deals a tower dealt on the stamps before. Older
 * stamps deal, replay and grade exactly as before; checks written for them pin new deals with `pinPreTowerScatter(true)`.
 * Shared by phone and server, pure.
 */
import { dealPinned, setDealPin } from "./dealEra";

/** The levels' stamp before (towerRev 1, 15 Nov 2026; Normal carried none). */
export const TOWER_REV_LEVELS_BEFORE = 1;
/** The scattered start on four posts, nothing on gold. */
export const TOWER_REV_SCATTER = 2;
/** Four posts at every level. */
export const TOWER_SCATTER_PEGS = 4;

/**
 * Each level's deal on the new stamp, keyed by the rings the level has always dealt (Easy 7, Normal 9, Hard 10, Expert
 * 12): the band the exact fewest moves (par) is drawn from. A level keeps its clock.
 */
export interface TowerScatterLevel {
  level: "easy" | "normal" | "hard" | "expert";
  discs: number;
  minMoves: readonly [number, number];
}
export const TOWER_SCATTER_LEVELS: readonly TowerScatterLevel[] = [
  // Starts with nothing on gold run 13–25 moves for 7 rings, 21–41 for 9, 25–49 for 10, 41–81 for 12 (a full search over
  // every start); each band sits round the gallery's par (21, 33, 41, 60), Expert's a little above it (64–70) so it
  // stays clearly below Hard on its 66 s full-by (logic-1-steps-check: 57–63 left the great bot 4 points under Hard).
  { level: "easy", discs: 7, minMoves: [19, 22] },
  { level: "normal", discs: 9, minMoves: [30, 34] },
  { level: "hard", discs: 10, minMoves: [38, 42] },
  { level: "expert", discs: 12, minMoves: [64, 70] },
];

export function towerScatterLevelFor(discs: number): TowerScatterLevel | null {
  return TOWER_SCATTER_LEVELS.find((l) => l.discs === discs) ?? null;
}

/** Checks written for the stamps before the scattered start pin new deals to them (returns the previous setting). */
export function pinPreTowerScatter(on: boolean): boolean {
  return setDealPin("preTowerScatter", on);
}

/** True while new Hanoi rounds are dealt the scattered start (the help texts describe it). */
export function towerScatterDealt(): boolean {
  return !dealPinned("preTowerScatter");
}

/** True for a Hanoi puzzle dealt the scattered start (four posts, nothing on gold at the start). */
export function towerScatter(puzzle: unknown): boolean {
  const p = puzzle as { type?: string; towerRev?: number } | null;
  return p?.type === "tower" && (p.towerRev ?? 0) >= TOWER_REV_SCATTER;
}
