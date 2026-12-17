/**
 * Regions (fillomino) `fillominoRev 3`, the Logic redesign (Joe, 14 Dec 2026, option A): every region size used in the
 * solution is given as a starting number at least once. The deal keeps a given of every size: a board whose givens
 * miss a size (only sizes 1 and 2 can be missed: the generator keeps a clue in every larger region) takes one more
 * given in the first region of that size, read row by row, on that region's first square. Adding a given the solution
 * agrees with never adds a solution, so the board keeps exactly one (regions-rev3-check re-proves it with the solver).
 * At every level: the layer runs after the level deals and the banks, so no bank entry is rewritten.
 *
 * The phone reads the deal's sizes from its givens alone (the solution stays on the server): on fillominoRev 3 the
 * given numbers are exactly the sizes in the solution, so the pad holds only those (`fillominoPadSizes`).
 *
 * Every older stamp deals, grades and reads exactly as before (fillominoRev 1 and 2: the pad 1–9). Checks written for
 * fillominoRev 2 pin new deals to it with `pinPreRegionsGiven(true)`. Shared by phone and server, pure.
 */
import { dealPinned, setDealPin } from "./dealEra";
import { FILLOMINO_MAX_N, fillominoGroups } from "./fillomino";

/** Regions' stroke rule (logicOverhaul2.ts FILLOMINO_REV_STROKE): what fillominoRev 3 is dealt over. */
export const FILLOMINO_REV_STROKE_DEALT = 2;
/** Regions: every region size given at least once. */
export const FILLOMINO_REV_SIZES = 3;

/** Checks written for fillominoRev 2 deal it (the stamp before the Logic redesign, 14 Dec 2026). */
export function pinPreRegionsGiven(on: boolean): boolean {
  return setDealPin("preRegionsGiven", on);
}

export function preRegionsGivenPinned(): boolean {
  return dealPinned("preRegionsGiven");
}

/** True for a Regions puzzle whose givens hold every region size of its solution. */
export function fillominoEverySizeGiven(puzzle: unknown): boolean {
  const p = puzzle as { type?: string; fillominoRev?: number } | null;
  return p?.type === "fillomino" && (p.fillominoRev ?? 0) >= FILLOMINO_REV_SIZES;
}

/** The sizes the solution uses, ascending. */
export function fillominoSolutionSizes(solution: readonly number[]): number[] {
  return [...new Set(solution.filter((v) => v > 0))].sort((a, b) => a - b);
}

/** The sizes the givens show, ascending. */
export function fillominoGivenSizes(givens: readonly number[]): number[] {
  return [...new Set(givens.filter((v) => v > 0))].sort((a, b) => a - b);
}

/**
 * The givens with one more for every size the solution uses and the givens miss: the first region of that size (row by
 * row, by its first square) gets its first square given. Givens the board already holds are unchanged.
 */
export function withEverySizeGiven(size: number, givens: readonly number[], solution: readonly number[]): number[] {
  const out = [...givens];
  const shown = new Set(givens.filter((v) => v > 0));
  for (const members of fillominoGroups(size, solution).cells) {
    const n = solution[members[0]!]!;
    if (shown.has(n)) continue;
    const first = Math.min(...members);
    out[first] = n;
    shown.add(n);
  }
  return out;
}

/** The deal layer: Regions one stamp above the stroke rule, its givens holding every size (pinned or other: unchanged). */
export function dealRegionsGiven<T extends { type: string }>(puzzle: T): T {
  if (dealPinned("preRegionsGiven")) return puzzle;
  const p = puzzle as unknown as { type: string; fillominoRev?: number; size?: number; givens?: number[]; solution?: number[] };
  if (p.type !== "fillomino" || p.fillominoRev !== FILLOMINO_REV_STROKE_DEALT) return puzzle;
  if (!Array.isArray(p.solution) || !Array.isArray(p.givens) || typeof p.size !== "number") return puzzle;
  return { ...puzzle, fillominoRev: FILLOMINO_REV_SIZES, givens: withEverySizeGiven(p.size, p.givens, p.solution) };
}

/**
 * The numbers the pad offers: on fillominoRev 3 the sizes the deal uses (its given numbers); on older stamps every
 * number 1–9, as before.
 */
export function fillominoPadSizes(puzzle: { fillominoRev?: number; givens: readonly number[]; type?: string } | null): number[] {
  if (puzzle && fillominoEverySizeGiven({ type: "fillomino", ...puzzle })) {
    const sizes = fillominoGivenSizes(puzzle.givens);
    if (sizes.length) return sizes;
  }
  return Array.from({ length: FILLOMINO_MAX_N }, (_, i) => i + 1);
}
