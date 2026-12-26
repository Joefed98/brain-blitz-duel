/**
 * Integer Pyramid's agreed gameplay (docs/gameplay/games/numpyramid.md, 22 Dec 2026), `depthRev` 4: four pyramids played
 * as two pairs. A linked brick stands in both pyramids of its pair but is one stone: it comes out of one tray (its
 * source), is spent once and shows twice, and clearing it anywhere gives it back once. Edits are free until Check, which
 * a pair passes when every sum in both its pyramids is true.
 *
 * The stored puzzle keeps `pyramids` (A and B of the first pair, then of the second) and adds `pairs`: each pair's links
 * and, on Expert, `common` (one tray for both pyramids, kept on A). Shared by phone and server, pure. The Trial numbers
 * are the constants and PYRAMID_PAIR_LEVELS.
 *
 * `depthRev` 5 (26 Dec 2026, "Game changes, Puzzles A"): one pair in place of two, on a 70 s clock, both pyramids always
 * at full size and a shared stone shown in both the moment it is over either. From Normal up the pair leans both ways: two
 * links, and each pyramid settles the one the other needs (PYRAMID_ONE_LEVELS). The log, the replay and the scoring's
 * shape are depthRev 4's.
 */
import type { Level } from "../levels/levels";
import { puzzlesANumbersLive } from "./puzzlesA";
import { npCells, npSeams, npSumState, npIndex } from "./numberPyramid";
import { stripTimeline } from "./standard/timeline";
import type { NumberPyramidPuzzleData } from "./types";

/** The stamp (Integer Pyramid's `depthRev`). */
export const PYRAMID_REV_PAIRS = 4;

/* Trial (Joe's tuning) */
/** A finish: up to this many points for speed, full by the level's `fullByS`. */
export const PYRAMID_PAIR_SPEED = 30;
/** A finish: this many points for clean Checks, less PYRAMID_PAIR_EACH for every failed one. */
export const PYRAMID_PAIR_CHECKS = 20;
export const PYRAMID_PAIR_EACH = 5;
/** Unfinished: this many points by the share of the round's stones standing right, a linked stone counted once. */
export const PYRAMID_PAIR_SHARE = 130;

export interface PyramidPairLevel {
  clockS: number;
  fullByS: number;
  /** Rows of A and B. */
  rows: readonly [4 | 5, 4];
  /** The bottom row's values. */
  bottom: readonly [number, number];
  /** Empty bricks of A and B, the linked ones apart. */
  empty: readonly [number, number];
  links: 1 | 2;
  /** Stones no brick takes, in A's and B's tray (added up in a common tray). */
  decoys: readonly [number, number];
  /** One tray for both pyramids of a pair. */
  common?: true;
}

export const PYRAMID_PAIR_LEVELS: Readonly<Record<Level, PyramidPairLevel>> = {
  easy: { clockS: 120, fullByS: 75, rows: [4, 4], bottom: [1, 9], empty: [3, 5], links: 1, decoys: [0, 0] },
  normal: { clockS: 120, fullByS: 75, rows: [5, 4], bottom: [2, 12], empty: [6, 5], links: 1, decoys: [1, 1] },
  hard: { clockS: 120, fullByS: 90, rows: [5, 4], bottom: [4, 16], empty: [9, 5], links: 2, decoys: [1, 1] },
  expert: { clockS: 120, fullByS: 90, rows: [5, 4], bottom: [8, 30], empty: [9, 5], links: 2, decoys: [2, 1], common: true },
};

/** depthRev 5's stamp and levels: one pair, 70 s. */
export const PYRAMID_REV_ONE = 5;
export const PYRAMID_ONE_LEVELS: Readonly<Record<Level, PyramidPairLevel>> = {
  easy: { clockS: 70, fullByS: 40, rows: [4, 4], bottom: [1, 9], empty: [3, 5], links: 1, decoys: [0, 0] },
  normal: { clockS: 70, fullByS: 45, rows: [5, 4], bottom: [2, 12], empty: [7, 5], links: 2, decoys: [1, 1] },
  hard: { clockS: 70, fullByS: 50, rows: [5, 4], bottom: [4, 16], empty: [9, 5], links: 2, decoys: [1, 1] },
  expert: { clockS: 70, fullByS: 50, rows: [5, 4], bottom: [8, 30], empty: [9, 5], links: 2, decoys: [2, 1], common: true },
};
/** The levels of the pairs dealt now. */
export const pyramidPairLevels = () => (puzzlesANumbersLive() ? PYRAMID_ONE_LEVELS : PYRAMID_PAIR_LEVELS);

/** A linked brick: its cell in A, its cell in B, and the pyramid whose tray holds its stone (0 = A, 1 = B). */
export interface NpLink {
  a: number;
  b: number;
  from: 0 | 1;
}
export interface NpPair {
  links: NpLink[];
  common?: true;
}
export type PyramidPairsPuzzle = NumberPyramidPuzzleData & { pairs: NpPair[] };

export function pyramidPairsDealt(puzzle: unknown): puzzle is PyramidPairsPuzzle {
  const p = puzzle as { type?: string; depthRev?: number; pairs?: unknown } | null;
  return p?.type === "numpyramid" && (p.depthRev ?? 0) >= PYRAMID_REV_PAIRS && Array.isArray(p.pairs);
}

export type Side = 0 | 1;

/**
 * A pair as one board: every brick has a slot (A's cells, then B's), a linked brick the one slot its two cells share;
 * every stone of the trays has a number (A's tray, then B's).
 */
export interface NpPairBoard {
  rows: readonly [number, number];
  /** Slot of a cell. */
  slot(side: Side, cell: number): number;
  /** The slots a stone goes in, in order. */
  empty: number[];
  /** Whose tray a slot takes from; null for either (a common tray). */
  owner(slot: number): Side | null;
  stones: { value: number; side: Side | null }[];
  givens: readonly [readonly (number | null)[], readonly (number | null)[]];
  links: readonly NpLink[];
}

export function npPairBoard(puzzle: PyramidPairsPuzzle, pair: number): NpPairBoard {
  const { links, common } = puzzle.pairs[pair]!;
  const boards = [puzzle.pyramids[pair * 2]!, puzzle.pyramids[pair * 2 + 1]!] as const;
  const shift = npCells(boards[0].rows);
  const slot = (side: Side, cell: number) => {
    const link = links.find((l) => (side ? l.b : l.a) === cell);
    if (link) return link.from ? shift + link.b : link.a;
    return side ? shift + cell : cell;
  };
  const empty = [...new Set(boards.flatMap((b, side) => b.givens.flatMap((g, cell) => (g == null ? [slot(side as Side, cell)] : []))))].sort((x, y) => x - y);
  return {
    rows: [boards[0].rows, boards[1].rows],
    slot,
    empty,
    owner: (s) => (common ? null : s < shift ? 0 : 1),
    stones: boards.flatMap((b, side) => b.tray.map((value) => ({ value, side: common ? null : (side as Side) }))),
    givens: [boards[0].givens, boards[1].givens],
    links,
  };
}

/** Stones on a pair, by slot. */
export type NpPairStones = Readonly<Record<number, number>>;

/** Whether a stone may stand on a slot: only out of the slot's own tray. */
export function npPairFits(board: NpPairBoard, stone: number, slot: number): boolean {
  return board.empty.includes(slot) && !!board.stones[stone] && board.stones[stone]!.side === board.owner(slot);
}

export function npPairValues(board: NpPairBoard, stones: NpPairStones, side: Side): (number | null)[] {
  return board.givens[side].map((g, cell) => {
    if (g != null) return g;
    const stone = stones[board.slot(side, cell)];
    return stone === undefined ? null : board.stones[stone]!.value;
  });
}

/** Every slot filled: the pair can be checked. */
export function npPairFull(board: NpPairBoard, stones: NpPairStones): boolean {
  return board.empty.every((s) => stones[s] !== undefined);
}

/** The broken sums of a pyramid ("row:col" of the top brick). */
export function npPairBroken(board: NpPairBoard, stones: NpPairStones, side: Side): string[] {
  return npSeams(board.givens[side], npPairValues(board, stones, side), board.rows[side]).flatMap((s) => (s.state === "wrong" ? [`${s.row}:${s.col}`] : []));
}

export function npPairTrue(board: NpPairBoard, stones: NpPairStones): boolean {
  return npPairFull(board, stones) && ([0, 1] as const).every((side) => {
    const v = npPairValues(board, stones, side);
    for (let r = 0; r < board.rows[side] - 1; r++) for (let c = 0; c <= r; c++) if (npSumState(v, npIndex(r, c), npIndex(r + 1, c), npIndex(r + 1, c + 1)) !== "right") return false;
    return true;
  });
}

/** `stone` set on `slot`: it leaves where it stood, and a stone already there swaps places or goes back to the tray. */
export function npPairSet(board: NpPairBoard, stones: NpPairStones, stone: number, slot: number): NpPairStones | null {
  if (!npPairFits(board, stone, slot) || stones[slot] === stone) return null;
  const next: Record<number, number> = { ...stones };
  const from = Object.keys(next).find((s) => next[Number(s)] === stone);
  const there = next[slot];
  if (from !== undefined) delete next[Number(from)];
  if (from !== undefined && there !== undefined && npPairFits(board, there, Number(from))) next[Number(from)] = there;
  next[slot] = stone;
  return next;
}

export function npPairClear(stones: NpPairStones, stone: number): NpPairStones | null {
  const from = Object.keys(stones).find((s) => stones[Number(s)] === stone);
  if (from === undefined) return null;
  const { [Number(from)]: _gone, ...rest } = stones;
  return rest;
}

/**
 * The round's log, replayed: "stone:slot" sets a stone, "stone" puts one back, "u" undoes the last edit on the pair, "c"
 * checks it. A Check needs every brick filled and something changed since the last failed one; anything else a phone
 * can't send is passed over.
 */
export interface PyramidPairsRun {
  /** Pairs passed; the pair being played is the next. */
  passed: number;
  stones: NpPairStones[];
  /** Failed Checks by pair. */
  failed: number[];
  /** The pair as its last failed Check found it (its broken sums stay marked until a stone of theirs moves). */
  checked: (NpPairStones | null)[];
  canUndo: boolean;
}

export function replayPyramidPairs(puzzle: PyramidPairsPuzzle, log: string): PyramidPairsRun {
  const n = puzzle.pairs.length;
  const boards = puzzle.pairs.map((_, i) => npPairBoard(puzzle, i));
  const run: PyramidPairsRun = { passed: 0, stones: boards.map(() => ({})), failed: boards.map(() => 0), checked: boards.map(() => null), canUndo: false };
  let history: NpPairStones[] = [];
  for (const event of stripTimeline(log).split(",")) {
    const i = run.passed;
    if (i >= n) break;
    const board = boards[i]!;
    const now = run.stones[i]!;
    if (event === "u") {
      const last = history.pop();
      if (last) run.stones[i] = last;
      continue;
    }
    if (event === "c") {
      if (!npPairCanCheck(board, now, run.checked[i]!)) continue;
      if (npPairTrue(board, now)) {
        run.passed++;
        history = [];
      } else {
        run.failed[i]!++;
        run.checked[i] = now;
      }
      continue;
    }
    const m = /^(\d{1,2})(?::(\d{1,2}))?$/.exec(event);
    if (!m) continue;
    const next = m[2] === undefined ? npPairClear(now, Number(m[1])) : npPairSet(board, now, Number(m[1]), Number(m[2]));
    if (!next) continue;
    history.push(now);
    run.stones[i] = next;
  }
  run.canUndo = history.length > 0;
  return run;
}

/** Every brick filled, and not the very numbers the last Check turned down. */
export function npPairCanCheck(board: NpPairBoard, stones: NpPairStones, checked: NpPairStones | null): boolean {
  if (!npPairFull(board, stones)) return false;
  return !checked || board.empty.some((s) => board.stones[stones[s]!]!.value !== board.stones[checked[s]!]!.value);
}

/** The sums still marked from the last failed Check: broken then, and holding the same three numbers now. */
export function npPairFlags(board: NpPairBoard, stones: NpPairStones, checked: NpPairStones | null, side: Side): string[] {
  if (!checked) return [];
  const then = npPairValues(board, checked, side);
  const now = npPairValues(board, stones, side);
  return npPairBroken(board, checked, side).filter((key) => {
    const [r, c] = key.split(":").map(Number) as [number, number];
    return [npIndex(r, c), npIndex(r + 1, c), npIndex(r + 1, c + 1)].every((cell) => now[cell] === then[cell]);
  });
}

/** Stones standing right over the round, a linked stone once, and how many it takes. Needs the solutions. */
export function pyramidPairsRight(puzzle: PyramidPairsPuzzle, run: PyramidPairsRun): { right: number; total: number } {
  let right = 0;
  let total = 0;
  puzzle.pairs.forEach((_, i) => {
    const board = npPairBoard(puzzle, i);
    total += board.empty.length;
    for (const s of board.empty) {
      const stone = run.stones[i]![s];
      if (stone !== undefined && board.stones[stone]!.value === npPairSolutionAt(puzzle, i, s)) right++;
    }
  });
  return { right, total };
}

function npPairSolutionAt(puzzle: PyramidPairsPuzzle, pair: number, slot: number): number | undefined {
  const shift = npCells(puzzle.pyramids[pair * 2]!.rows);
  return slot < shift ? puzzle.solutions?.[pair * 2]?.[slot] : puzzle.solutions?.[pair * 2 + 1]?.[slot - shift];
}

/** The solution as a round's events, pair by pair, each with its Check (checks, demos and the simulated players). */
export function pyramidPairsSolution(puzzle: PyramidPairsPuzzle, pair: number, order?: readonly number[]): string[] {
  const board = npPairBoard(puzzle, pair);
  const used = new Set<number>();
  const events = (order ?? board.empty).map((s) => {
    const stone = board.stones.findIndex((t, k) => !used.has(k) && t.value === npPairSolutionAt(puzzle, pair, s) && t.side === board.owner(s));
    used.add(stone);
    return `${stone}:${s}`;
  });
  return [...events, "c"];
}
