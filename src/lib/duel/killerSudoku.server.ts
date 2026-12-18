/**
 * Box Six as Killer Sudoku (`sudokuRev 2`, the Logic redesign, 14 Dec 2026): the board builder and the deal. Server only.
 *
 * A board is built from one seed: a random valid 6 × 6 grid (2 × 3 boxes), cages grown on it (joined squares, no digit
 * twice, sizes in the level's range), and the level's givens (8, 3, 1, 0). It is kept only when the exact solver proves
 * exactly one solution (killerSudoku.ts countKillerSolutions) and the person-style solver finishes it inside the level's
 * band (killerPersonSolve: the advanced steps and one-step trials it needed). Building takes a while at Expert, so rooms
 * and practice deal from a proved bank (killerSudokuBank.server.json, `bun scripts/killer-sudoku-bank.ts [--check]`,
 * rebuilt byte for byte), the entry and one of its four mirror images (the left-right and top-bottom mirrors keep boxes,
 * cages and sums) picked by the room seed, so a room's board is the same for everyone. killer-sudoku-check re-proves
 * every entry and every mirror.
 */
import bank from "./killerSudokuBank.server.json";
import { randomBelow } from "./random";
import { saltSeed, seededRng, type SeededRng } from "./seededRng";
import {
  SUDOKU_REV_KILLER,
  countKillerSolutions,
  killerPersonSeconds,
  killerPersonSolve,
  preKillerPinned,
  type KillerCage,
  type KillerPersonResult,
  type KillerPuzzle,
} from "./killerSudoku";
import { KILLER_LEVELS, KILLER_LEVEL_NAMES, type KillerLevelName, type KillerLevelSettings } from "./killerSudokuLevels";
import { SUDOKU_BOX_COLS, SUDOKU_BOX_ROWS, SUDOKU_CELLS, SUDOKU_COLS } from "./types";

const N = SUDOKU_COLS;

/** A random valid grid from the seed (backtracking over seeded digit orders). */
export function killerGrid(rng: SeededRng): number[] {
  const grid = new Array<number>(SUDOKU_CELLS).fill(0);
  const box = (c: number) => Math.floor(Math.floor(c / N) / SUDOKU_BOX_ROWS) * (N / SUDOKU_BOX_COLS) + Math.floor((c % N) / SUDOKU_BOX_COLS);
  const fits = (c: number, d: number) => {
    for (let i = 0; i < SUDOKU_CELLS; i++) {
      if (grid[i] !== d || i === c) continue;
      if (Math.floor(i / N) === Math.floor(c / N) || i % N === c % N || box(i) === box(c)) return false;
    }
    return true;
  };
  const fill = (c: number): boolean => {
    if (c === SUDOKU_CELLS) return true;
    for (const d of rng.shuffle([1, 2, 3, 4, 5, 6])) {
      if (!fits(c, d)) continue;
      grid[c] = d;
      if (fill(c + 1)) return true;
      grid[c] = 0;
    }
    return false;
  };
  fill(0);
  return grid;
}

/** Cages grown on a solution: each from the first free square (reading order), into joined free squares with new digits. */
export function growCages(solution: readonly number[], rng: SeededRng, sizes: readonly [number, number], weights?: readonly number[]): KillerCage[] {
  const own = new Array<number>(SUDOKU_CELLS).fill(-1);
  const cages: KillerCage[] = [];
  const [lo, hi] = sizes;
  const pickSize = () => {
    if (!weights) return rng.int(lo, hi);
    const total = weights.reduce((a, b) => a + b, 0);
    let x = rng.next() * total;
    for (let i = 0; i < weights.length; i++) {
      x -= weights[i]!;
      if (x < 0) return lo + i;
    }
    return hi;
  };
  for (let start = 0; start < SUDOKU_CELLS; start++) {
    if (own[start] !== -1) continue;
    const id = cages.length;
    const cells = [start];
    let digits = 1 << (solution[start]! - 1);
    own[start] = id;
    const want = pickSize();
    while (cells.length < want) {
      const options: number[] = [];
      for (const c of cells) {
        const r = Math.floor(c / N);
        const col = c % N;
        for (const n of [r > 0 ? c - N : -1, r < N - 1 ? c + N : -1, col > 0 ? c - 1 : -1, col < N - 1 ? c + 1 : -1]) {
          if (n >= 0 && own[n] === -1 && !(digits & (1 << (solution[n]! - 1))) && !options.includes(n)) options.push(n);
        }
      }
      if (!options.length) break;
      const n = options[rng.below(options.length)]!;
      own[n] = id;
      cells.push(n);
      digits |= 1 << (solution[n]! - 1);
    }
    cells.sort((a, b) => a - b);
    cages.push({ cells, sum: cells.reduce((a, c) => a + solution[c]!, 0) });
  }
  // A single-square cage gives its digit away; fold it into a neighbouring cage where its digit is new there.
  for (let k = 0; k < cages.length; k++) {
    const cage = cages[k]!;
    if (cage.cells.length !== 1) continue;
    const c = cage.cells[0]!;
    const r = Math.floor(c / N);
    const col = c % N;
    for (const n of [r > 0 ? c - N : -1, r < N - 1 ? c + N : -1, col > 0 ? c - 1 : -1, col < N - 1 ? c + 1 : -1]) {
      if (n < 0) continue;
      const other = cages[own[n]!]!;
      if (other === cage || other.cells.length >= hi + 1) continue;
      if (other.cells.some((x) => solution[x] === solution[c])) continue;
      other.cells.push(c);
      other.cells.sort((a, b) => a - b);
      other.sum += solution[c]!;
      own[c] = own[n]!;
      cage.cells = [];
      break;
    }
  }
  return cages.filter((cage) => cage.cells.length > 0).sort((a, b) => a.cells[0]! - b.cells[0]!);
}

export interface KillerBoard {
  givens: number[];
  solution: number[];
  cages: KillerCage[];
}

/** One try at a board from a seed (not yet proved). */
export function killerCandidate(seed: number, settings: KillerLevelSettings): KillerBoard {
  const rng = seededRng(seed);
  const solution = killerGrid(rng);
  const cages = growCages(solution, rng, settings.sizes, settings.weights);
  const givens = new Array<number>(SUDOKU_CELLS).fill(0);
  for (const c of rng.shuffle(Array.from({ length: SUDOKU_CELLS }, (_, i) => i)).slice(0, settings.givens)) givens[c] = solution[c]!;
  return { givens, solution, cages };
}

/** True when the person's solve sits in the level's band. */
export function inKillerBand(person: KillerPersonResult, settings: KillerLevelSettings, givens?: readonly number[]): boolean {
  if (!person.solved) return false;
  // Inside 90 % of the clock at a person's pace.
  if (givens && killerPersonSeconds(givens, person) > (settings.timeMs / 1000) * 0.9) return false;
  const [aLo, aHi] = settings.advanced;
  const [tLo, tHi] = settings.trials;
  return person.advanced >= aLo && person.advanced <= aHi && person.trials >= tLo && person.trials <= tHi;
}

/** A proved board: exactly one solution, and the person's solve in the level's band; null when this seed's isn't. */
export function provedKillerBoard(seed: number, settings: KillerLevelSettings): (KillerBoard & { person: KillerPersonResult }) | null {
  const board = killerCandidate(seed, settings);
  if (countKillerSolutions(board.givens, board.cages) !== 1) return null;
  const person = killerPersonSolve(board.givens, board.cages);
  if (!inKillerBand(person, settings, board.givens)) return null;
  if (person.grid.join("") !== board.solution.join("")) return null;
  // The deal mirrors a board (unpackKiller): every mirror must sit in the band too (the person's order of steps differs).
  const packed = packKiller(seed, board);
  for (let mirror = 1; mirror < 4; mirror++) {
    const m = unpackKiller(packed, mirror);
    const p = killerPersonSolve(m.givens, m.cages);
    if (!inKillerBand(p, settings, m.givens) || p.grid.join("") !== m.solution.join("")) return null;
  }
  return { ...board, person };
}

/* ------------------------------------------------------------------ the bank and its mirrors */

/** A bank entry, packed: the solution's 36 digits, the givens' squares, each cage as its squares and sum. */
export interface KillerBankEntry {
  /** The seed it was built from (the bank script rebuilds it from this). */
  seed: number;
  solution: string;
  givens: number[];
  cages: [number[], number][];
}

export const KILLER_BANK = bank as unknown as Record<KillerLevelName, KillerBankEntry[]>;

/** A square's image under a mirror: bit 1 the left-right mirror, bit 2 the top-bottom (both keep 2 × 3 boxes). */
export function mirrorCell(cell: number, mirror: number): number {
  const r = Math.floor(cell / N);
  const c = cell % N;
  return ((mirror & 2 ? N - 1 - r : r) * N) + (mirror & 1 ? N - 1 - c : c);
}

/** A bank entry unpacked and mirrored (0–3), cages ordered by their first square. */
export function unpackKiller(entry: KillerBankEntry, mirror = 0): KillerBoard {
  const solution = new Array<number>(SUDOKU_CELLS).fill(0);
  for (let c = 0; c < SUDOKU_CELLS; c++) solution[mirrorCell(c, mirror)] = Number(entry.solution[c]);
  const givens = new Array<number>(SUDOKU_CELLS).fill(0);
  for (const c of entry.givens) givens[mirrorCell(c, mirror)] = solution[mirrorCell(c, mirror)]!;
  const cages = entry.cages
    .map(([cells, sum]) => ({ cells: cells.map((c) => mirrorCell(c, mirror)).sort((a, b) => a - b), sum }))
    .sort((a, b) => a.cells[0]! - b.cells[0]!);
  return { givens, solution, cages };
}

/** Packs a proved board for the bank. */
export function packKiller(seed: number, board: KillerBoard): KillerBankEntry {
  return {
    seed,
    solution: board.solution.join(""),
    givens: board.givens.flatMap((g, c) => (g ? [c] : [])),
    cages: board.cages.map((cage) => [cage.cells, cage.sum]),
  };
}

/** The level's board for a deal: a bank entry and mirror from the room seed (a fresh draw without one). */
export function dealKillerBoard(level: KillerLevelName, bankSeed: number | undefined): KillerPuzzle {
  const settings = KILLER_LEVELS[level];
  const pool = KILLER_BANK[level];
  if (!pool?.length) throw new Error(`Box Six Killer ${level} bank is empty (bun scripts/killer-sudoku-bank.ts)`);
  const pick = bankSeed === undefined ? randomBelow(pool.length * 4) : saltSeed(bankSeed, `sudoku:killer:${level}`) % (pool.length * 4);
  const board = unpackKiller(pool[Math.floor(pick / 4)]!, pick % 4);
  return {
    type: "sudoku",
    sudokuRev: SUDOKU_REV_KILLER,
    givens: board.givens,
    solution: board.solution,
    cages: board.cages,
    timeLimitMs: settings.timeMs,
    killerFullByS: settings.fullByS,
    ...(settings.clashes === "check" ? { clashes: "check" as const } : {}),
    ...(settings.hideUsed ? { hideUsed: true } : {}),
  };
}

/**
 * The deal layer (generate.server.ts DEAL_LAYERS, last): a Box Six on sudokuRev 1 becomes Killer Sudoku, the board of
 * the deal's level from the bank by the room seed; the score stamps the base deal carries are kept. Pinned
 * (`preKiller`) or any other puzzle: unchanged.
 */
export function dealKillerSudoku<T extends { type: string }>(puzzle: T, context?: { level?: string | undefined; bankSeed?: number | undefined }): T {
  if (preKillerPinned()) return puzzle;
  const p = puzzle as unknown as { type: string; sudokuRev?: number };
  if (p.type !== "sudoku" || p.sudokuRev !== 1) return puzzle;
  const level = (KILLER_LEVEL_NAMES as readonly string[]).includes(context?.level ?? "") ? (context!.level as KillerLevelName) : "normal";
  const { givens: _g, solution: _s, timeLimitMs: _t, clashes: _c, hideUsed: _h, ...stamps } = puzzle as unknown as Record<string, unknown>;
  return { ...stamps, ...dealKillerBoard(level, context?.bankSeed) } as unknown as T;
}
