/**
 * Ascend's lit rows (ascendRev 3, 26 Dec 2026, "Game changes, Puzzles A"): the coins stand in rows, and instead of the
 * whole board reshuffling, a few rows slide. From the moment one slide lands the next slide's rows are lit with arrows,
 * so a player can work out where every number will be before it goes. On the slide, each unclaimed number in a lit row
 * takes the place of the next unclaimed number the way the arrows point (the last goes round to the other end); gold
 * numbers stay where they are, so what has been found changes where the rest land.
 *
 * Everything here is worked out from the stored deal and the player's own taps, by the phone and the server alike.
 */
import type { NumberHuntPuzzleData } from "./types";

export const ASCEND_REV_ROWS = 3;

/** One slide: the rows that move (0 at the top) and the way (1 right, -1 left). */
export interface AscendShift {
  rows: number[];
  dir: 1 | -1;
}

export interface AscendRows {
  /** The places in each row, top down; places are numbered row by row, left to right. */
  sizes: number[];
  /** The place each number starts in, in the counting order (as `spots`). */
  cells: number[];
  /** Slide k lands at (k + 1) × `moveMs`. */
  shifts: AscendShift[];
}

/** A number that has just moved takes no taps for this long, so a tap meant for the one before it never counts. */
export const ASCEND_ROW_GUARD_MS = 350;

/** Each level's clock and full-speed time on this stamp, s (it was 60 s at Easy and Normal, full by 15 and 40). */
export const ASCEND_ROW_CLOCKS = {
  easy: { limitS: 40, fullByS: 15 },
  normal: { limitS: 45, fullByS: 30 },
  hard: { limitS: 42, fullByS: 33 },
  expert: { limitS: 55, fullByS: 51 },
} as const;
/** The level each count of numbers is dealt at. */
export const ASCEND_LEVEL_OF: Readonly<Record<number, keyof typeof ASCEND_ROW_CLOCKS>> = { 16: "easy", 24: "normal", 32: "hard", 40: "expert" };

/**
 * Each board's rows, slide interval and rows to a slide (from each slide on), by its count of numbers (Easy's sixteen
 * never move and need none). Trial values.
 */
export const ASCEND_ROW_LEVELS = {
  24: { sizes: [4, 4, 4, 4, 4, 4], moveMs: 5_000, rowsAt: [2, 2, 2, 3], jitter: [3, 2] },
  32: { sizes: [5, 4, 5, 4, 5, 4, 5], moveMs: 4_000, rowsAt: [3, 3, 3, 4], jitter: [1, 1] },
  40: { sizes: [5, 5, 5, 5, 5, 5, 5, 5], moveMs: 4_000, rowsAt: [4, 4, 4, 5], jitter: [1, 1] },
} as const;

export type AscendRowLevel = (typeof ASCEND_ROW_LEVELS)[keyof typeof ASCEND_ROW_LEVELS];

export function ascendRowLevel(count: number): AscendRowLevel | null {
  return (ASCEND_ROW_LEVELS as Record<number, AscendRowLevel>)[count] ?? null;
}

/** The rows of a round dealt on this stamp; null for every older round and for Easy, whose numbers never move. */
export function ascendRowsOf(puzzle: Pick<NumberHuntPuzzleData, "ascendRev" | "rows">): AscendRows | null {
  return (puzzle.ascendRev ?? 0) >= ASCEND_REV_ROWS ? (puzzle.rows ?? null) : null;
}

/** Where every number is at a moment of the round. */
export interface AscendRowState {
  /** Each number's place, in the counting order. */
  cells: number[];
  /** Slides landed. */
  landed: number;
  /** The slide each number last moved on (0: not yet), and whether it went round the end on it. */
  movedOn: number[];
  round: boolean[];
}

export function ascendRowsStart(rows: AscendRows): AscendRowState {
  return { cells: [...rows.cells], landed: 0, movedOn: rows.cells.map(() => 0), round: rows.cells.map(() => false) };
}

/** Lands every slide due by round-clock `t`, with the first `reached` numbers gold. Changes `state`. */
export function ascendRowsTo(rows: AscendRows, moveMs: number, state: AscendRowState, reached: number, t: number): void {
  while (state.landed < rows.shifts.length && t >= (state.landed + 1) * moveMs) {
    const shift = rows.shifts[state.landed]!;
    state.landed += 1;
    for (const row of shift.rows) {
      const from = rows.sizes.slice(0, row).reduce((a, b) => a + b, 0), to = from + rows.sizes[row]!;
      const live = state.cells.map((cell, i) => ({ cell, i })).filter(({ cell, i }) => i >= reached && cell >= from && cell < to).sort((a, b) => a.cell - b.cell);
      if (live.length < 2) continue;
      live.forEach(({ i }, k) => {
        const next = (k + shift.dir + live.length) % live.length;
        state.cells[i] = live[next]!.cell;
        state.movedOn[i] = state.landed;
        state.round[i] = shift.dir > 0 ? next < k : next > k;
      });
    }
  }
}

/** True while number `index` has only just moved, so a tap on it counts for nothing. */
export function ascendJustMoved(state: AscendRowState, moveMs: number, index: number, t: number): boolean {
  const on = state.movedOn[index] ?? 0;
  return on > 0 && t - on * moveMs < ASCEND_ROW_GUARD_MS;
}
