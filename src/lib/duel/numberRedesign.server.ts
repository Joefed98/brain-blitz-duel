/**
 * The Number redesign's deal layer (numberRedesign.ts): each game moves onto its redesign stamp over the stamp it was
 * dealt on today. Server only (Exact's par is worked out from the rack here, once, and stored).
 */
import { BALLPARK_REV_WIDE, EXACT_REV_PAR, exactFewestSteps, NP_REV_DECOY, preNumberRedesignPinned } from "./numberRedesign";
import { npCountSolutionsFast } from "./numberPyramidLevels";
import { BALANCE_REV_LEVELS } from "./balanceLevels";
import { BALLPARK_REV_BULLS } from "./ballparkBullseyes";
import { targetRoundsOf, usesTargetRounds } from "./targetRounds";
import type { NumberPyramidPuzzleData, TargetNumberPuzzleData } from "./types";

/** The layer: the redesign's stamps, or the puzzle unchanged with the pin or for any other game. */
export function dealNumberRedesign<T extends { type: string }>(puzzle: T): T {
  if (preNumberRedesignPinned()) return puzzle;
  if (puzzle.type === "target") {
    const p = puzzle as unknown as TargetNumberPuzzleData & { exactParRev?: number };
    if (p.exactParRev !== undefined) return puzzle;
    const pars = targetRoundsOf(p).map((r, i) => {
      // generateTargetRounds already proves shortest routes (the Normal bank excludes
      // four-tile shortcuts, the final racks require all six). Do not search the banks
      // again in the room start path. An unproved single rack still needs the solver.
      const proved = usesTargetRounds(p) ? p.solutions?.[i]?.length : undefined;
      const steps = proved ?? exactFewestSteps(r.tiles, r.target);
      // No exact answer at all (never dealt today): par is every number joined.
      return Number.isFinite(steps) ? steps : r.tiles.length - 1;
    });
    return { ...puzzle, exactParRev: EXACT_REV_PAR, numberClockRev: 1, ...(usesTargetRounds(p) ? { pars } : { par: pars[0] }) };
  }
  // The shared deadline replaces the local 400 ms early submission on current scales.
  if (puzzle.type === "balance" && (puzzle as { balanceRev?: number }).balanceRev === BALANCE_REV_LEVELS && !("numberClockRev" in puzzle)) {
    return { ...puzzle, numberClockRev: 1 };
  }
  // Ballpark: the wider bands over today's standard deal (depthRev 3, the bullseyes stamp).
  const bp = puzzle as { ballparkRev?: number; depthRev?: number };
  if (puzzle.type === "numline" && bp.ballparkRev === undefined && bp.depthRev === BALLPARK_REV_BULLS) return { ...puzzle, ballparkRev: BALLPARK_REV_WIDE, numberClockRev: 1 };
  if (puzzle.type === "numpyramid") {
    // A Hard or Expert deal (the level is stamped after the layers, so it is read from the deal): a level deal (its own
    // speed line) whose trays carry decoys. Easy deals none and Normal is no level deal: both stay as they are.
    const p = puzzle as unknown as NumberPyramidPuzzleData & { npDecoyRev?: number };
    if (p.npDecoyRev !== undefined || p.speedFullByS === undefined || !p.solutions) return puzzle;
    const decoys = p.pyramids.some((b) => b.tray.length > b.givens.filter((g) => g == null).length);
    if (!decoys) return puzzle;
    return { ...puzzle, npDecoyRev: NP_REV_DECOY, pyramids: p.pyramids.map((b, i) => ({ ...b, tray: oneDecoyTray(b.givens, b.tray, p.solutions![i]!, b.rows) })) };
  }
  return puzzle;
}

/** A small fixed hash (FNV-1a over the numbers), so the decoy's choice and place come from the board alone. */
function hash(values: readonly number[]): number {
  let h = 2166136261;
  for (const v of values) h = Math.imul(h ^ (v & 0xffff), 16777619) >>> 0;
  return h;
}

/**
 * Integer Pyramid (npDecoyRev 1): the tray's real tiles in their dealt order with today's decoys taken out, and one decoy
 * one more than a real stone added: the stone picked from the board's hash among those whose number plus one is not
 * already in the tray, keeping the board's one solution (proved by npCountSolutionsFast); in at a hashed place. A board
 * where no stone keeps it unique keeps today's tray (number-redesign-check counts them).
 */
export function oneDecoyTray(givens: readonly (number | null)[], tray: readonly number[], solution: readonly number[], rows: number): number[] {
  const need = new Map<number, number>();
  givens.forEach((g, cell) => {
    if (g == null) need.set(solution[cell]!, (need.get(solution[cell]!) ?? 0) + 1);
  });
  const real: number[] = [];
  for (const t of tray) {
    const n = need.get(t) ?? 0;
    if (n > 0) {
      need.set(t, n - 1);
      real.push(t);
    }
  }
  const stones = givens.map((g, cell) => (g == null ? solution[cell]! : null)).filter((v): v is number => v !== null);
  const h = hash([...solution, ...tray]);
  const options = [...new Set(stones)].filter((v) => !real.includes(v + 1)).sort((a, b) => a - b);
  for (let k = 0; k < options.length; k++) {
    const decoy = options[(h + k) % options.length]! + 1;
    const at = (h >>> 8) % (real.length + 1);
    const next = [...real.slice(0, at), decoy, ...real.slice(at)];
    if (npCountSolutionsFast(givens, next, rows) === 1) return next;
  }
  return [...tray];
}
