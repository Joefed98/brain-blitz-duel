/**
 * Box Six's wider set of Killer grids (sudokuRev 3): the boards and their proof. A board is kept only when it has one answer,
 * its cages vary, it opens with cages that can be read at once, and the person-style solver, which reasons with the cages
 * (killerSudoku.ts killerPersonSolve), finishes every mirror of it inside the level's band. Server only.
 */
import { cageCombos, countKillerSolutions, killerPersonSolve, type KillerCage, type KillerPersonResult } from "../killerSudoku";
import { growCages, killerGrid, packKiller, unpackKiller, type KillerBankEntry, type KillerBoard } from "../killerSudoku.server";
import { PERSON_TRIAL_S } from "../logicHuman.server";
import { randInt } from "../random";
import { seededRng } from "../seededRng";
import { SUDOKU_CELLS, SUDOKU_COLS, type SudokuPuzzleData } from "../types";
import BANK from "./boxBank.server.json";
import PACE_BANK from "./boxPaceBank.server.json";
import { levelPace2Live, levelPaceLive } from "../levelPace";
import { BOX_LEVELS, BOX_PACE2_SHOWN, BOX_PACE_LEVELS, SUDOKU_REV_VARIED } from "./boxRules";
import type { LogicDec22Context } from "./deal.server";
import type { LogicDec22Level } from "./live";

const BOX_BANK = BANK as unknown as Record<LogicDec22Level, KillerBankEntry[]>;
/** The level pace's own boards (scripts/logic-dec22-bank.ts boxPace); a level without any keeps the bank above. */
const PACE: Partial<Record<LogicDec22Level, KillerBankEntry[]>> = PACE_BANK as unknown as Partial<Record<LogicDec22Level, KillerBankEntry[]>>;
const bankOf = (level: LogicDec22Level) => (levelPaceLive() && PACE[level]?.length ? PACE[level]! : BOX_BANK[level]);
const levels = () => (levelPaceLive() ? BOX_PACE_LEVELS : BOX_LEVELS);
const within = (n: number, [lo, hi]: readonly [number, number]) => n >= lo && n <= hi;

export function dealBox(base: Record<string, unknown>, context: LogicDec22Context): Record<string, unknown> {
  const { givens: _g, solution: _s, cages: _c, clashes: _k, hideUsed: _h, timeLimitMs: _t, killerFullByS: _f, ...stamps } = base;
  const set = levels()[context.level];
  const pool = bankOf(context.level);
  const at = context.pick(pool.length * 4);
  const { givens, solution, cages } = unpackKiller(pool[at >> 2]!, at & 3);
  for (let k = levelPace2Live() ? (BOX_PACE2_SHOWN[context.level] ?? 0) : 0; k > 0; k--) {
    const blanks = givens.flatMap((d, i) => (d ? [] : [i]));
    const square = blanks[context.pick(blanks.length)]!;
    givens[square] = solution[square]!;
  }
  const puzzle: SudokuPuzzleData = {
    type: "sudoku",
    sudokuRev: SUDOKU_REV_VARIED,
    givens,
    solution,
    cages,
    timeLimitMs: set.timeLimitMs,
    killerFullByS: set.fullByS,
    ...(set.clashes === "check" ? { clashes: "check" as const } : {}),
    ...(set.hideUsed ? { hideUsed: true } : {}),
  };
  return { ...stamps, ...puzzle };
}

/** The different cage shapes on a grid (a turned shape is a different one). */
export function cageShapes(cages: readonly KillerCage[]): number {
  const N = SUDOKU_COLS;
  return new Set(
    cages.map(({ cells }) => {
      const top = Math.min(...cells.map((c) => Math.floor(c / N)));
      const left = Math.min(...cells.map((c) => c % N));
      return cells.map((c) => `${Math.floor(c / N) - top}${(c % N) - left}`).join(" ");
    }),
  ).size;
}
/** Cages of two that can be read at once: their total can be made only one way. */
export const openingCages = (cages: readonly KillerCage[]): number => cages.filter((c) => c.cells.length === 2 && cageCombos(2, c.sum).length === 1).length;

/** The least a person needs, at the human limits (logicHuman.server.ts): a tap on each square and its digit, and 1.5 s a reasoning step. */
export const boxPersonSeconds = (givens: readonly number[], person: KillerPersonResult) => givens.filter((g) => !g).length * 0.55 + (person.advanced + person.trials) * PERSON_TRIAL_S;

export function boxBoardHolds(name: LogicDec22Level, board: KillerBoard): boolean {
  const level = levels()[name];
  if (!board.cages.every((c) => within(c.cells.length, level.sizes))) return false;
  if (openingCages(board.cages) < level.openings || cageShapes(board.cages) < level.shapes) return false;
  const person = killerPersonSolve(board.givens, board.cages);
  if (!person.solved || person.grid.some((d, c) => d !== board.solution[c])) return false;
  return within(person.advanced, level.advanced) && within(person.trials, level.trials) && boxPersonSeconds(board.givens, person) <= level.fullByS;
}

/** One try at a level's board under the caller's seeded randomness. */
export function tryBox(name: LogicDec22Level): KillerBankEntry | null {
  const level = levels()[name];
  const seed = randInt(1, 2_000_000_000);
  const rng = seededRng(seed);
  const solution = killerGrid(rng);
  const cages = growCages(solution, rng, level.sizes, level.weights);
  const givens = new Array<number>(SUDOKU_CELLS).fill(0);
  for (const c of rng.shuffle(solution.map((_, i) => i)).slice(0, level.givens)) givens[c] = solution[c]!;
  const board: KillerBoard = { givens, solution, cages };
  if (!boxBoardHolds(name, board) || countKillerSolutions(givens, cages) !== 1) return null;
  const entry = packKiller(seed, board);
  return [1, 2, 3].every((mirror) => boxBoardHolds(name, unpackKiller(entry, mirror))) ? entry : null;
}
