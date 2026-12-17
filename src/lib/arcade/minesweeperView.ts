/**
 * Minefield's live board geometry and its finish timeline (the Logic redesign, Joe's round 3, 14 Dec 2026; display and
 * input mapping only: the sim never reads any of it, taps still reach it as squares).
 *
 * The live stage draws the board on its own: no HUD row in the world (the counters ride in the stage's goal row), a
 * 6-unit frame round the board, and squares up to 1.25× taller than wide where that fills the space down to the
 * Reveal / Flag row. A square is MINES_CELL (36) units wide and `cellH` tall; a tap is mapped back through the same
 * geometry (minesViewCellAt), so what is drawn is exactly what is tapped. Replays, reveals, intro stills and the checks'
 * renders keep the square board (minesweeper.renderer.ts drawMinesweeper).
 */
import { MINES_BOOM, MINES_CELL, MINES_FLAG, minesGeoFor, type MinesState } from "./minesweeper";

/** The frame round the live board (world units). */
export const MINES_RIM = 6;
/** The tallest square: 1.25 × its width (Joe's round 3). */
export const MINES_CELL_H_MAX = Math.floor(MINES_CELL * 1.25);

export interface MinesViewGeo {
  rev: number;
  cols: number;
  rows: number;
  cells: number;
  cellW: number;
  cellH: number;
  boardX: number;
  boardY: number;
  /** The goal row's band across the top of the frame (world units; 0 where the counters live elsewhere). */
  band: number;
  boardW: number;
  boardH: number;
  worldW: number;
  worldH: number;
}

/**
 * The live board for a revision at a square height (clamped to 36–45 units, in eighths of a unit), with an optional
 * band across the top of its frame where the stage lays the goal row (the counters) over the world.
 */
export function minesViewGeo(rev: number | null | undefined, cellH: number = MINES_CELL, band = 0): MinesViewGeo {
  const g = minesGeoFor(rev);
  const top = Math.max(0, Math.ceil(band));
  const h = Math.max(MINES_CELL, Math.min(MINES_CELL_H_MAX, Math.round(cellH * 8) / 8));
  const boardW = g.cols * MINES_CELL;
  const boardH = g.rows * h;
  return {
    rev: g.rev,
    cols: g.cols,
    rows: g.rows,
    cells: g.cells,
    cellW: MINES_CELL,
    cellH: h,
    boardX: MINES_RIM,
    boardY: MINES_RIM + top,
    band: top,
    boardW,
    boardH,
    worldW: boardW + 2 * MINES_RIM,
    worldH: boardH + 2 * MINES_RIM + top,
  };
}

/**
 * The square height that fills a box (CSS px) of the given size: the board drawn at the box's width, its squares as
 * tall as the box's height allows, never under square, never over 1.25×. A box too short for square squares keeps
 * them square (the world then fits the height, uniformly).
 */
export function minesFitCellH(rev: number | null | undefined, boxW: number, boxH: number, band = 0): number {
  const g = minesViewGeo(rev);
  if (!(boxW > 0) || !(boxH > 0)) return MINES_CELL;
  const scale = boxW / g.worldW;
  // In eighths of a unit, rounded down, so the board reaches the slot's foot without passing it.
  const fit = Math.floor(((boxH / scale - 2 * MINES_RIM - Math.max(0, Math.ceil(band))) / g.rows) * 8) / 8;
  return Math.max(MINES_CELL, Math.min(MINES_CELL_H_MAX, fit));
}

/** The goal row's band in world units for a slot of this width: `px` CSS pixels tall at the board's width. */
export function minesGoalBand(rev: number | null | undefined, boxW: number, px: number): number {
  if (!(boxW > 0) || !(px > 0)) return 0;
  return Math.ceil((px * minesViewGeo(rev).worldW) / boxW);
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

/** How long each finish plays on the board before the run is sent (the stage's end hold, ms). */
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

/** When the banner shows (ms after the finish starts). */
export const MINES_BANNER_AT: Record<MinesFinishKind, number> = { win: 900, loss: 950 };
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
