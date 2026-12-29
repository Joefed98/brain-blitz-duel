/**
 * Minefield's live board geometry and its finish's order (the signed look of Dec 2026; display and input mapping only: the
 * sim never reads any of it, taps still reach it as squares).
 *
 * The live world is the whole play area under the header: the count over the board, then the board, centred. A square is
 * MINES_CELL (36) units wide and `cellH` tall; a tap is mapped back through the same geometry (minesViewCellAt), so what
 * is drawn is exactly what is tapped. Easy keeps square squares; the bigger boards fill the space, their squares up to a
 * quarter taller (or shorter) than wide. Replays, reveals, intro stills and the checks' renders keep the square board
 * (minesweeper.renderer.ts drawMinesweeper).
 */
import { MINES_BOOM, MINES_CELL, MINES_FLAG, minesGeoFor, type MinesState } from "./minesweeper";

export interface MinesViewGeo {
  rev: number;
  cols: number;
  rows: number;
  cells: number;
  cellW: number;
  cellH: number;
  boardX: number;
  boardY: number;
  boardW: number;
  boardH: number;
  worldW: number;
  worldH: number;
}

/** The play area's margins round the board (CSS px): the sides, the count's row above and the gap to the buttons. */
export const MINES_PAD = { side: 4, top: 37, foot: 5 } as const;
/** The furthest a square may leave square, either way, on the boards that fill the space. */
const STRETCH = 1.25;

/** The live board in a play area of this size (CSS px). `square`: Easy's square squares. `top`: the room over the board. */
export function minesViewGeo(rev: number | null | undefined, boxW: number, boxH: number, square: boolean, top: number = MINES_PAD.top): MinesViewGeo {
  const g = minesGeoFor(rev);
  const w = boxW > 0 ? boxW : 390;
  const h = boxH > 0 ? boxH : 720;
  const roomW = Math.max(40, w - 2 * MINES_PAD.side);
  const roomH = Math.max(40, h - top - MINES_PAD.foot);
  let cw = roomW / g.cols;
  let ch = roomH / g.rows;
  if (square) cw = ch = Math.min(cw, ch);
  else {
    cw = Math.min(cw, ch * STRETCH);
    ch = Math.min(ch, cw * STRETCH);
  }
  // World units to a CSS px, and everything in eighths of a unit.
  const u = MINES_CELL / cw;
  const eighth = (v: number) => Math.round(v * 8) / 8;
  const cellH = eighth(ch * u);
  const boardW = g.cols * MINES_CELL;
  const boardH = g.rows * cellH;
  const worldW = eighth(w * u);
  const worldH = eighth(h * u);
  return {
    rev: g.rev,
    cols: g.cols,
    rows: g.rows,
    cells: g.cells,
    cellW: MINES_CELL,
    cellH,
    boardX: eighth((worldW - boardW) / 2),
    boardY: eighth(top * u + Math.max(0, roomH * u - boardH) / 2),
    boardW,
    boardH,
    worldW,
    worldH,
  };
}

/** The square under a world point of the live board, or −1 off the board. */
export function minesViewCellAt(x: number, y: number, v: MinesViewGeo): number {
  const col = Math.floor((x - v.boardX) / v.cellW);
  const row = Math.floor((y - v.boardY) / v.cellH);
  if (col < 0 || col >= v.cols || row < 0 || row >= v.rows) return -1;
  return row * v.cols + col;
}

/** A square's box on the live board. */
export function minesViewCellRect(cell: number, v: MinesViewGeo): { x: number; y: number; w: number; h: number } {
  return { x: v.boardX + (cell % v.cols) * v.cellW, y: v.boardY + Math.floor(cell / v.cols) * v.cellH, w: v.cellW, h: v.cellH };
}

/* ================================ The finish ================================ */

export type MinesFinishKind = "win" | "loss";

/** How long the stage holds a finished run before it is sent (ms); the signed finish is registered in puzzles/logicB. */
export const MINES_WIN_MS = 1800;
export const MINES_LOSS_MS = 1500;
/** Under reduced motion: one short fade to the finished board. */
export const MINES_FINISH_REDUCED_MS = 600;

/** Only the old deals shortened the submission delay along with the animation. */
export function minesSubmissionHold(kind: MinesFinishKind | null, holdRev: number | undefined, reduced: boolean): number {
  if (!kind) return 0;
  if (!holdRev && reduced) return MINES_FINISH_REDUCED_MS;
  return kind === "win" ? MINES_WIN_MS : MINES_LOSS_MS;
}

/** When, at the buzzer, the flags are judged (ringed gold on a mine, struck through on a safe square). */
export const MINES_JUDGE_AT = 800;

/** One square's moment in a finish: a mine's flag turning gold (win), a mine shown (loss). */
export interface MinesFinishStep {
  cell: number;
  at: number;
}

/**
 * The finish's order: the win turns every mine into a gold flag, out from the last square opened; the loss shows every
 * mine not already flagged or hit, out from the board's middle. Spread over about 700 ms whatever the count.
 */
export function minesFinishPlan(s: Pick<MinesState, "rev" | "mines" | "open" | "lastOpen">, kind: MinesFinishKind): MinesFinishStep[] {
  const g = minesGeoFor(s.rev);
  const cells: number[] = [];
  for (let cell = 0; cell < g.cells; cell++) {
    if (!s.mines[cell] || s.open[cell] === MINES_BOOM) continue;
    if (kind === "loss" && s.open[cell] === MINES_FLAG) continue;
    cells.push(cell);
  }
  const from = kind === "win" && s.lastOpen >= 0 ? s.lastOpen : Math.floor(g.rows / 2) * g.cols + Math.floor(g.cols / 2);
  const fx = from % g.cols;
  const fy = Math.floor(from / g.cols);
  const dist = (c: number) => Math.hypot((c % g.cols) - fx, Math.floor(c / g.cols) - fy);
  cells.sort((a, b) => dist(a) - dist(b) || a - b);
  const step = cells.length > 1 ? Math.min(70, 700 / (cells.length - 1)) : 0;
  return cells.map((cell, i) => ({ cell, at: Math.round(100 + i * step) }));
}
