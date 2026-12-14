/**
 * The Number redesign's deal layer (numberRedesign.ts): each game moves onto its redesign stamp over the stamp it was
 * dealt on today. Server only (Exact's par is worked out from the rack here, once, and stored).
 */
import { BALLPARK_REV_WIDE, EXACT_REV_PAR, exactFewestSteps, preNumberRedesignPinned } from "./numberRedesign";
import { BALLPARK_REV_BULLS } from "./ballparkBullseyes";
import { targetRoundsOf, usesTargetRounds } from "./targetRounds";
import type { TargetNumberPuzzleData } from "./types";

/** The layer: the redesign's stamps, or the puzzle unchanged with the pin or for any other game. */
export function dealNumberRedesign<T extends { type: string }>(puzzle: T): T {
  if (preNumberRedesignPinned()) return puzzle;
  if (puzzle.type === "target") {
    const p = puzzle as unknown as TargetNumberPuzzleData & { exactParRev?: number };
    if (p.exactParRev !== undefined) return puzzle;
    const pars = targetRoundsOf(p).map((r) => {
      const steps = exactFewestSteps(r.tiles, r.target);
      // No exact answer at all (never dealt today): par is every number joined.
      return Number.isFinite(steps) ? steps : r.tiles.length - 1;
    });
    return { ...puzzle, exactParRev: EXACT_REV_PAR, ...(usesTargetRounds(p) ? { pars } : { par: pars[0] }) };
  }
  // Ballpark: the wider bands over today's standard deal (depthRev 3, the bullseyes stamp).
  const bp = puzzle as { ballparkRev?: number; depthRev?: number };
  if (puzzle.type === "numline" && bp.ballparkRev === undefined && bp.depthRev === BALLPARK_REV_BULLS) return { ...puzzle, ballparkRev: BALLPARK_REV_WIDE };
  return puzzle;
}

