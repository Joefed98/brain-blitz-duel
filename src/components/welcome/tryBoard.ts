/**
 * Blockzone's "your go" board (docs/welcome.md): four rows each one block short, and an upright bar three columns to the
 * left of the gap. Set up here for the lesson alone: never dealt, recorded, sent or scored, and the round the player then
 * plays is the server's own, from its own empty well.
 *
 * Nothing moves until the player drags the bar over the gap; the game's own rules then let it fall, lock and clear. No
 * input is ever made for them: once they have let the bar go over the gap, only the well's own gravity runs, and quickly.
 */
import { BF_HIDDEN, BF_INPUT_MOVE, BF_ROWS, BF_W, bf6Init, bfApply, bfCells, blockfallGameFor, BLOCKFALL_REV_CASCADE, type BfState } from "@/lib/arcade/blockfall";
import { WELCOME_LEVEL } from "@/lib/firstOpen";

/** From the bottom up: each square's shape + 1, and 0 for the gap. */
const ROWS = ["1663344074", "1673347044", "1672267045", "1772266055"];
export const TRY_GAP = 7;
const BAR = 0;
const UPRIGHT = 1;
const BAR_COL = 4;
/** The visible row the bar's top stands on, and the rows the gap runs down. */
const BAR_TOP = 3;
export const TRY_GAP_TOP = 16;
/** How many of the well's own ticks go by in one while the bar falls: about a second from the top to the gap. */
const FALL_TICKS = 11;

/** The bar's cells, as [column, row on show]. */
export function barCells(state: BfState): [number, number][] {
  return bfCells(state.piece.shape, state.piece.turn).map(([i, j]) => [state.piece.x + i, state.piece.y + j - BF_HIDDEN]);
}

export function tryBoard(): BfState {
  const board = new Array<number>(BF_ROWS * BF_W).fill(0);
  ROWS.forEach((row, up) => {
    [...row].forEach((value, col) => {
      board[(BF_ROWS - 1 - up) * BF_W + col] = Number(value);
    });
  });
  const [i, j] = bfCells(BAR, UPRIGHT)[0]!;
  const start = bf6Init(1, WELCOME_LEVEL);
  return { ...start, board, piece: { shape: BAR, turn: UPRIGHT, x: BAR_COL - i, y: BAR_TOP + BF_HIDDEN - j }, queue: [6, 0, 5, ...start.queue] };
}

export interface TryRun {
  state: BfState;
  /** Dragged over the gap: the well's own clock runs from here. */
  over: boolean;
  /** Ticks since the rows filled; null before. */
  filled: number | null;
}

export const tryRun = (): TryRun => ({ state: tryBoard(), over: false, filled: null });

/** The player's own drag, one column at a time; it is over the gap the moment it stands there. */
export function moveBar(run: TryRun, columns: number): void {
  for (let n = Math.abs(columns); n > 0 && !run.over; n--) {
    run.state = bfApply(run.state, { k: BF_INPUT_MOVE, a: Math.sign(columns) });
    run.over = barCells(run.state).every(([col]) => col === TRY_GAP);
  }
}

/** One tick of the lesson: the rules alone, with no input. It stops on the cleared well, before another piece comes. */
export function tickTry(run: TryRun): void {
  if (!run.over) return;
  const game = blockfallGameFor(BLOCKFALL_REV_CASCADE, WELCOME_LEVEL);
  for (let n = run.filled === null ? FALL_TICKS : 1; n > 0; n--) {
    const next = game.step(run.state, null);
    if (!next.chain && run.filled !== null) return;
    run.state = next;
    if (next.chain && run.filled === null) {
      run.filled = 0;
      return;
    }
  }
  if (run.filled !== null) run.filled += 1;
}
