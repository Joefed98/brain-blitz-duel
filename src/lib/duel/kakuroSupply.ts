/**
 * Kakuro's agreed gameplay (docs/gameplay/games/kakuro.md, 22 Dec 2026), `kakuroRev` 4: a few digits have an exact supply
 * across the grid. Every copy must be used, no more can go in, and an unavailable digit never can. The grid has one
 * answer with the supply and at least two without it, and every step to it can be reasoned out (the person-like solver,
 * kakuro.server.ts). Shared by phone and server, pure; the deals are kakuroSupply.server.ts.
 */
import type { Level } from "../levels/levels";
import { kakuroRunBroken, kakuroRuns, decodeKakuro, type KakuroRun } from "./kakuro";
import { levelPaceLive } from "./levelPace";
import type { KakuroPuzzleData, KakuroSupply } from "./types";

export const KAKURO_REV_SUPPLY = 4;

/* ---- Trial numbers (Joe's tuning) ---- */
export const KAKURO_SUPPLY_SPEED = 30;
/** Accuracy points, less this many for each rule-breaking digit entered (corrected ones too). */
export const KAKURO_SUPPLY_CLEAN = 20;
export const KAKURO_SUPPLY_CLEAN_PER = 5;

export interface KakuroSupplyLevel {
  /** Squares across and down, the clue row and column included. */
  size: number;
  rows: number;
  whiteMin: number;
  whiteMax: number;
  /** Most white 2 × 2 blocks in a layout. */
  maxBlocks: number;
  /** One entry a restricted digit: the copies it may have, lowest and highest (0 = unavailable). */
  supply: readonly (readonly [number, number])[];
  /** The person-like solver's passes to the last square, fewest and most. */
  passes: readonly [number, number];
  /** Most of the runs that only one set of digits can make (a forced combination). */
  forcedMax: number;
  /** The clue helper ignores the supply (Expert). */
  plainSets?: boolean;
  fullByS: number;
  /** Most answers the clues alone may leave. */
  most: number;
}

export const KAKURO_SUPPLY_LEVELS: Record<Level, KakuroSupplyLevel> = {
  easy: { size: 5, rows: 5, whiteMin: 9, whiteMax: 11, maxBlocks: 9, supply: [[0, 0]], passes: [1, 3], forcedMax: 1, fullByS: 60, most: 80 },
  normal: { size: 6, rows: 6, whiteMin: 16, whiteMax: 19, maxBlocks: 7, supply: [[0, 0], [1, 1]], passes: [2, 5], forcedMax: 0.6, fullByS: 60, most: 80 },
  hard: { size: 7, rows: 6, whiteMin: 20, whiteMax: 23, maxBlocks: 9, supply: [[1, 2], [1, 2]], passes: [3, 4], forcedMax: 0.15, fullByS: 60, most: 80 },
  expert: { size: 7, rows: 7, whiteMin: 26, whiteMax: 28, maxBlocks: 12, supply: [[0, 0], [1, 2], [1, 2]], passes: [4, 12], forcedMax: 0.3, plainSets: true, fullByS: 77, most: 300 },
};

/**
 * The level pace's grids (levelPace.ts, `paceRev` 1, 2 Jan 2027): fewer squares at every level, so each finishes inside its
 * clock. Each level is still bigger than the one below.
 */
export const KAKURO_PACE_LEVELS: Record<Level, KakuroSupplyLevel> = {
  easy: { ...KAKURO_SUPPLY_LEVELS.easy, whiteMin: 7, whiteMax: 8 },
  normal: { ...KAKURO_SUPPLY_LEVELS.normal, rows: 5, whiteMin: 12, whiteMax: 14, passes: [2, 4] },
  hard: { ...KAKURO_SUPPLY_LEVELS.hard, size: 6, rows: 6, whiteMin: 14, whiteMax: 16 },
  expert: { ...KAKURO_SUPPLY_LEVELS.expert, rows: 6, whiteMin: 17, whiteMax: 19, passes: [3, 12] },
};

/** The grids dealt now. */
export const kakuroSupplyLevels = (): Record<Level, KakuroSupplyLevel> => (levelPaceLive() ? KAKURO_PACE_LEVELS : KAKURO_SUPPLY_LEVELS);

type Supplied = Pick<KakuroPuzzleData, "supply" | "white">;

export function kakuroSupplyDealt(puzzle: { type?: string; kakuroRev?: number } | null | undefined): boolean {
  return puzzle?.type === "kakuro" && (puzzle.kakuroRev ?? 0) >= KAKURO_REV_SUPPLY;
}

/** A restricted digit's supply on this grid, or null for an unrestricted one. */
export function kakuroSupplyOf(puzzle: Pick<KakuroPuzzleData, "supply">, digit: number): KakuroSupply | null {
  return puzzle.supply?.find((s) => s.digit === digit) ?? null;
}

/** Copies of a restricted digit still to place (null when it isn't restricted). */
export function kakuroCopiesLeft(puzzle: Supplied, values: readonly number[], digit: number): number | null {
  const s = kakuroSupplyOf(puzzle, digit);
  return s ? s.copies - puzzle.white.filter((c) => values[c] === digit).length : null;
}

/** Whether a digit can still go in a square (replacing what is there). */
export function kakuroCanEnter(puzzle: Supplied, values: readonly number[], cell: number, digit: number): boolean {
  const left = kakuroCopiesLeft(puzzle, values, digit);
  return left === null || left > 0 || values[cell] === digit;
}

/** A clue's digit set the supply rules out: it needs a restricted digit that is used up and isn't already in the run. */
export function kakuroSetUnsupplied(puzzle: Supplied, values: readonly number[], set: readonly number[], placed: readonly number[]): boolean {
  return set.some((d) => !placed.includes(d) && (kakuroCopiesLeft(puzzle, values, d) ?? 1) <= 0);
}

/**
 * The rule-breaking digits entered over a round's drafts: a digit already in its run, one that leaves a run it joins
 * unable to make its clue when it still could, or one past its supply (the phone never lets that one in). Each entry
 * counts, a corrected one too; a digit that keeps the rules but proves wrong later never does.
 */
export function kakuroBrokenEntries(puzzle: KakuroPuzzleData, drafts: readonly string[]): number {
  const runs = kakuroRuns(puzzle);
  const runsOf = new Map<number, KakuroRun[]>();
  for (const run of runs) for (const c of run.cells) runsOf.set(c, [...(runsOf.get(c) ?? []), run]);
  let prev = new Array<number>(puzzle.size * puzzle.size).fill(0);
  let broken = 0;
  for (const draft of drafts) {
    const next = decodeKakuro(draft, puzzle);
    // Squares cleared first, then each new digit in turn, so two changes in one draft are judged one at a time.
    const at = prev.map((v, c) => (next[c] === v ? v : 0));
    for (const c of puzzle.white) {
      const d = next[c]!;
      if (!d || d === at[c]) continue;
      const over = !kakuroCanEnter(puzzle, at, c, d);
      const before = (runsOf.get(c) ?? []).map((run) => kakuroRunBroken(run, at));
      at[c] = d;
      if (over || (runsOf.get(c) ?? []).some((run, i) => run.cells.some((o) => o !== c && at[o] === d) || (!before[i] && kakuroRunBroken(run, at)))) broken++;
    }
    prev = next;
  }
  return broken;
}
