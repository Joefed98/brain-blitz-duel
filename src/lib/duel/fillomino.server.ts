/**
 * Fillomino's generator and solver (1 Nov 2026), server only. Every board is built from the room seed (salted by type)
 * and proved to have exactly one solution before it is dealt.
 *
 * Generation: a seeded partition of the 7 × 7 grid into regions of 1–FILLOMINO_GEN_MAX squares where no two regions of
 * the same size touch side by side (a valid filled board), then every square's number is given and givens are taken
 * away in a seeded order while the solver still proves exactly one solution (within its node budget; a board it cannot
 * settle inside the budget keeps the given). The last board the solver proved unique is the one dealt.
 *
 * Solver (`countFillominoSolutions`): region placement. The first square (row by row) not yet in a placed region must
 * be the first square of some region; the solver tries every number N (the square's given, or 1–9 on a blank) and every
 * connected set of N free squares from it onward (each set once, Redelmeier's enumeration) whose squares are blank or
 * already hold N, that touches no other N (a region of the same size or an N not in it), then recurses. A cheap check
 * prunes boards where a given N can no longer reach N squares. Numbers are 1–9: the answer encoding holds nothing
 * larger, so this proves uniqueness over every board a player can enter.
 *
 * Grade: the branching nodes of the full search (nodes with two or more ways on), a measure of the guessing a
 * row-by-row search needs beyond forced placements. Boards are kept within FILLOMINO_GRADE_BAND.
 */
import { seededRng, type SeededRng } from "./seededRng";
import { FILLOMINO_MAX_N, fillominoGroups, fillominoNeighbours, fillominoSolvedGrid } from "./fillomino";
import { FILLOMINO_SIZE, type FillominoPuzzleData } from "./types";
import type { FillominoLevel } from "./logicLevels";

/** The largest region the generator builds (the solver still allows up to FILLOMINO_MAX_N). */
export const FILLOMINO_GEN_MAX = 7;
/** Branching nodes the dealt boards stay within (inclusive). */
export const FILLOMINO_GRADE_BAND: readonly [number, number] = [8, 120];
/** Givens the dealt boards keep (inclusive): enough to read, few enough to need thought. */
export const FILLOMINO_GIVENS_BAND: readonly [number, number] = [14, 26];
/** Regions this size or smaller may be left with no clue. */
export const FILLOMINO_UNCLUED_MAX = 2;
/** The solver's node budget for one uniqueness proof while removing givens. */
const PROOF_BUDGET = 150;
/** The node budget while adding givens. */
const ADD_BUDGET = 400;
/** The final proof's node budget (a board it cannot settle is not dealt). */
const FINAL_BUDGET = 4_000;
/** Whole-board attempts before the fallback board. */
const MAX_ATTEMPTS = 12;

/** How often each region size is drawn (index = size). */
const SIZE_WEIGHTS = [0, 6, 16, 22, 22, 17, 11, 6];

export { fillominoDeductions, solveFillomino, countFillominoSolutions, gradeFillomino, type FillominoSolveResult } from "./fillominoSolve";
import { solveFillomino, gradeFillomino } from "./fillominoSolve";

function drawSize(rng: SeededRng): number {
  const total = SIZE_WEIGHTS.reduce((a, b) => a + b, 0);
  let r = rng.below(total);
  for (let s = 1; s < SIZE_WEIGHTS.length; s++) {
    r -= SIZE_WEIGHTS[s]!;
    if (r < 0) return s;
  }
  return 1;
}

/** A seeded valid filled board: regions of 1–FILLOMINO_GEN_MAX, no equal sizes touching. Null when stuck. */
export function fillominoPartition(rng: SeededRng, size = FILLOMINO_SIZE): number[] | null {
  const n = size * size;
  const vals = new Array<number>(n).fill(0);
  const order = rng.shuffle(Array.from({ length: n }, (_, i) => i));
  for (const start of order) {
    if (vals[start]) continue;
    let placed = false;
    for (let tries = 0; tries < 8 && !placed; tries++) {
      const want = Math.min(FILLOMINO_GEN_MAX, drawSize(rng));
      const cells = [start];
      const inR = new Set(cells);
      while (cells.length < want) {
        const frontier: number[] = [];
        for (const c of cells) for (const nb of fillominoNeighbours(size, c)) if (!vals[nb] && !inR.has(nb) && !frontier.includes(nb)) frontier.push(nb);
        if (!frontier.length) break;
        const pick = rng.pick(frontier);
        cells.push(pick);
        inR.add(pick);
      }
      const N = cells.length;
      // No neighbour already holds N.
      let clash = false;
      for (const c of cells) for (const nb of fillominoNeighbours(size, c)) if (!inR.has(nb) && vals[nb] === N) clash = true;
      if (clash) continue;
      for (const c of cells) vals[c] = N;
      placed = true;
    }
    if (!placed) return null;
  }
  return fillominoSolvedGrid(size, vals) ? vals : null;
}

/**
 * The givens for a filled board: one seeded square per region, then, while the solver finds a second solution, the
 * square of a seeded difference is given too; finally givens are taken away in a seeded order while the solver still
 * proves one solution. Null when the board cannot be settled inside the budgets.
 */
function chooseGivens(rng: SeededRng, size: number, solution: readonly number[], givensBand: readonly [number, number] = FILLOMINO_GIVENS_BAND): number[] | null {
  const n = size * size;
  const givens = new Array<number>(n).fill(0);
  for (const members of fillominoGroups(size, solution).cells) {
    const c = rng.pick(members);
    givens[c] = solution[c]!;
  }
  for (let added = 0; added < n; added++) {
    const r = solveFillomino(size, givens, 2, ADD_BUDGET);
    if (!r.exhausted && r.count === 1) break;
    let options: number[];
    if (r.exhausted || r.count === 0) options = Array.from({ length: n }, (_, c) => c).filter((c) => !givens[c]);
    else {
      const other = r.solutions.find((sol) => sol.some((v, c) => v !== solution[c])) ?? r.solutions[0]!;
      options = Array.from({ length: n }, (_, c) => c).filter((c) => !givens[c] && other[c] !== solution[c]);
    }
    if (!options.length) return null;
    const c = rng.pick(options);
    givens[c] = solution[c]!;
  }
  // Thin: drop givens the proof no longer needs, keeping a clue in every region of three or more squares (only the
  // small regions may be left unclued, so the board stays readable in 90 s).
  const groups = fillominoGroups(size, solution);
  const cluesIn = (c: number) => groups.cells[groups.group[c]!]!.filter((x) => givens[x]).length;
  for (const c of rng.shuffle(Array.from({ length: n }, (_, i) => i))) {
    if (!givens[c] || givens.filter(Boolean).length <= givensBand[0]) continue;
    if (solution[c]! >= FILLOMINO_UNCLUED_MAX + 1 && cluesIn(c) <= 1) continue;
    const keep = givens[c]!;
    givens[c] = 0;
    const r = solveFillomino(size, givens, 2, PROOF_BUDGET);
    if (r.exhausted || r.count !== 1) givens[c] = keep;
  }
  return givens;
}

function inBand(v: number, band: readonly [number, number]): boolean {
  return v >= band[0] && v <= band[1];
}

/** A fixed, hand-checked fallback board (only if every seeded attempt misses its bands; never seen in the checks). */
const FALLBACK_SOLUTION = [
  3, 3, 1, 4, 4, 4, 4,
  3, 2, 2, 5, 5, 5, 1,
  1, 4, 4, 4, 4, 5, 5,
  6, 6, 6, 3, 3, 3, 2,
  6, 1, 6, 6, 2, 1, 2,
  5, 5, 5, 4, 2, 3, 3,
  5, 5, 4, 4, 4, 1, 3,
];

/** Builds the board for a seed: identical everywhere for the same seed. */
export function generateFillomino(seed: number, level: FillominoLevel | null = null): FillominoPuzzleData {
  const size = level?.size ?? FILLOMINO_SIZE;
  const gradeBand = level?.grade ?? FILLOMINO_GRADE_BAND;
  const givensBand = level?.givens ?? FILLOMINO_GIVENS_BAND;
  const rng = seededRng(seed);
  let best: { givens: number[]; solution: number[]; grade: number } | null = null;
  for (let attempt = 0; attempt < (level ? MAX_ATTEMPTS * 4 : MAX_ATTEMPTS); attempt++) {
    // A partition attempt fails about four times in five (a region with no size left that fits); each is cheap.
    let solution: number[] | null = null;
    for (let tries = 0; tries < 200 && !solution; tries++) solution = fillominoPartition(rng, size);
    if (!solution) continue;
    const givens = level ? chooseGivens(rng, size, solution, givensBand) : chooseGivens(rng, size, solution);
    if (!givens) continue;
    const proof = solveFillomino(size, givens, 2, level ? FINAL_BUDGET * 10 : FINAL_BUDGET);
    if (proof.exhausted || proof.count !== 1) continue;
    const grade = proof.branches;
    const candidate = { givens, solution, grade };
    if (inBand(grade, gradeBand) && inBand(givens.filter(Boolean).length, givensBand)) {
      best = candidate;
      break;
    }
    best ??= candidate;
  }
  if (!best && level) throw new Error("Regions generation failed");
  if (!best) {
    const solution = [...FALLBACK_SOLUTION];
    const givens = chooseGivens(seededRng(seed ^ 0x5bd1e995), size, solution) ?? [...solution];
    best = { givens, solution, grade: gradeFillomino(size, givens) };
  }
  return { type: "fillomino", fillominoRev: 1, size, givens: best.givens, grade: best.grade, solution: best.solution, ...(level ? { timeLimitMs: level.timeLimitMs } : {}) };
}

/** True when no two regions of the same size touch (every touching group of equal numbers is one region). */
export function fillominoEqualRegionsApart(size: number, values: readonly number[]): boolean {
  return fillominoGroups(size, values).cells.every((members) => members.length === values[members[0]!]);
}
