/**
 * Blockzone versus drawn (display only; it reads the match and writes nothing). The player's own well is Blockzone's own
 * renderer (blockfall.renderer.ts), imported and unchanged, so a new look there shows here too. This file adds only what a
 * match needs round it: the other player's well in small, the score line, and the rows waiting for each player.
 *
 * The rail beside the well is as tall as the well, a row for a row: what stands in it is what will come up from the floor.
 * Its bottom batch lands first, and its colour fills as its warning runs out.
 */
import { BF_H, BF_HIDDEN, BF_W, bfCells, type BfState } from "@/lib/arcade/blockfall";
import { BF_VIEW, drawBfSquare, drawBlockfall, type BfView } from "@/lib/arcade/blockfall.renderer";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { BLOCKZONE_LIVE_RUN_TICKS, waitingRows, type BlockzoneSeat } from "./game";
import { BLOCKZONE_LIVE_TUNING as T } from "./tuning";

export const BLOCKZONE_LIVE_VIEW = { width: 390, height: 844 };
/** Where the player's own well (all of BF_VIEW) is drawn. */
const SCALE = 0.91;
export const BLOCKZONE_LIVE_WELL = { x: 390 - BF_VIEW.width * SCALE - 1, y: 844 - BF_VIEW.height * SCALE - 6, scale: SCALE };
/** Blockzone's wide cabinet inside BF_VIEW: its well's top, and a square's size. */
const WELL_TOP = 45;
const CELL = 37;
const MINI = 5;

const WARM = "#FFB02E";
const HOT = "#FF5A5A";
const FONT = "system-ui, sans-serif";

export interface BlockzoneLiveView {
  mine: BlockzoneSeat;
  theirs: BlockzoneSeat;
  /** The match's tick now. */
  tick: number;
  /** The other player isn't connected. */
  away: boolean;
}

/** A page point to the own well's coordinates (hands.ts), from this view's. */
export function blockzoneLiveToWell(x: number, y: number): { x: number; y: number } {
  return { x: (x - BLOCKZONE_LIVE_WELL.x) / SCALE, y: (y - BLOCKZONE_LIVE_WELL.y) / SCALE };
}

/** Waiting rows as a stack on `floor`, a square a row. */
function rail(ctx: CanvasRenderingContext2D, seat: BlockzoneSeat, tick: number, x: number, floor: number, cell: number, width: number): void {
  let y = floor;
  for (const w of seat.waiting) {
    const left = Math.max(0, w.at - tick);
    const share = 1 - Math.min(1, left / T.warnTicks);
    const h = w.rows * cell;
    y -= h;
    ctx.fillStyle = "#2C3950";
    ctx.fillRect(x, y, width, h);
    ctx.fillStyle = left < TICKS_PER_SECOND ? HOT : WARM;
    ctx.fillRect(x, y + h * (1 - share), width, h * share);
    ctx.fillStyle = "#050B16";
    for (let i = 0; i < w.rows; i++) ctx.fillRect(x, y + i * cell, width, Math.max(1, cell / 14));
  }
}

/** The other player's well: the settled squares and their falling piece, without effects. */
function mini(ctx: CanvasRenderingContext2D, well: BfState, x: number, y: number): void {
  ctx.fillStyle = "#09132B";
  ctx.fillRect(x, y, BF_W * MINI, BF_H * MINI);
  const square = (shape: number, col: number, row: number): void => {
    if (row >= 0) drawBfSquare(ctx, shape, x + col * MINI, y + row * MINI, MINI);
  };
  for (let row = 0; row < BF_H; row++)
    for (let col = 0; col < BF_W; col++) {
      const v = well.board[(row + BF_HIDDEN) * BF_W + col]!;
      if (v) square(v - 1, col, row);
    }
  if (!well.ended && !well.chain) for (const [cx, cy] of bfCells(well.piece.shape, well.piece.turn)) square(well.piece.shape, well.piece.x + cx, well.piece.y + cy - BF_HIDDEN);
  ctx.strokeStyle = "rgba(255,122,107,0.9)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 1, y - 1, BF_W * MINI + 2, BF_H * MINI + 2);
}

/** The whole picture, in BLOCKZONE_LIVE_VIEW's units (the caller has scaled the context). */
export function drawBlockzoneLive(ctx: CanvasRenderingContext2D, v: BlockzoneLiveView, pressed?: BfView): void {
  const { width: W, height: H } = BLOCKZONE_LIVE_VIEW;
  const text = (line: string, x: number, y: number, size: number, colour = "#FFFFFF", align: CanvasTextAlign = "left"): void => {
    ctx.fillStyle = colour;
    ctx.font = `700 ${size}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(line, x, y);
  };
  ctx.fillStyle = "#050B16";
  ctx.fillRect(0, 0, W, H);

  // The strip on top: the other player's well and what waits for them, the clock, and both players' rows and points.
  mini(ctx, v.theirs.well, 330, 8);
  rail(ctx, v.theirs, v.tick, 320, 8 + BF_H * MINI, MINI, 6);
  text(v.away ? "Them (away)" : "Them", 312, 18, 13, "#FF9A8C", "right");
  text(`${v.theirs.well.lines} rows`, 312, 38, 15, "#FFFFFF", "right");
  text(`${v.theirs.score} pts`, 312, 58, 13, "#A9B8CF", "right");
  text(`sent ${v.theirs.sent}`, 312, 78, 13, "#A9B8CF", "right");
  text("You", 12, 18, 13, "#5EE0A0");
  text(`${v.mine.well.lines} rows`, 12, 38, 15);
  text(`${v.mine.score} pts`, 12, 58, 13, "#A9B8CF");
  text(`sent ${v.mine.sent}`, 12, 78, 13, "#A9B8CF");
  const seconds = Math.max(0, Math.ceil((BLOCKZONE_LIVE_RUN_TICKS - Math.max(0, v.tick)) / TICKS_PER_SECOND));
  text(String(seconds), 170, 42, 36, seconds <= 10 ? HOT : "#FFFFFF", "center");
  const coming = waitingRows(v.mine);
  if (coming) {
    const next = v.mine.waiting[0]!;
    const left = Math.max(0, Math.ceil((next.at - v.tick) / TICKS_PER_SECOND));
    text(`${coming} ${coming === 1 ? "row" : "rows"} coming${left ? ` in ${left}` : ""}`, 170, 78, 13, left <= 1 ? HOT : WARM, "center");
  }

  // The player's own well, by Blockzone's own renderer, and the rail beside it.
  const { x, y, scale } = BLOCKZONE_LIVE_WELL;
  ctx.save();
  ctx.translate(x, y);
  drawBlockfall(ctx, { ...v.mine.well, pts: v.mine.score }, { width: BF_VIEW.width * scale, height: BF_VIEW.height * scale }, pressed);
  ctx.restore();
  const cell = CELL * scale;
  const top = y + WELL_TOP * scale;
  ctx.fillStyle = "#09132B";
  ctx.fillRect(6, top, 22, BF_H * cell);
  rail(ctx, v.mine, v.tick, 6, top + BF_H * cell, cell, 22);
  ctx.strokeStyle = coming ? WARM : "#38687B";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(5, top - 1, 24, BF_H * cell + 2);
}
