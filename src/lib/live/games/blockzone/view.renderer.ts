/**
 * Blockzone versus drawn (display only; it reads the match and writes nothing). The player's own well is Blockzone's own
 * renderer (blockfall.renderer.ts, blockzoneNeon.renderer.ts), imported and unchanged, so a new look there shows here too. This file adds only what a
 * match needs round it: the other player's well in small, the score line, and the rows waiting for each player.
 *
 * The rail beside the well is as tall as the well, a row for a row: what stands in it is what will come up from the floor.
 * Its bottom batch lands first, and its colour fills as its warning runs out.
 */
import { BF_H, BF_HIDDEN, BF_W, bfCells, type BfState } from "@/lib/arcade/blockfall";
import { BF_VIEW, drawBfSquare, drawBlockfall, type BfView } from "@/lib/arcade/blockfall.renderer";
import { blockzoneLayout } from "@/lib/arcade/blockzoneNeon.renderer";
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { FieldLag, type FieldPhone } from "../../field/phone";
import { replayFieldRecord } from "../../field/record";
import { waitingRows, type BlockzoneLiveState, type BlockzoneSeat } from "./game";
import { BLOCKZONE_LIVE_TUNING, type BlockzoneLiveTuning } from "./tuning";

export const BLOCKZONE_LIVE_VIEW = { width: 390, height: 844 };
/** Where the player's own well (all of BF_VIEW) is drawn. */
const SCALE = 0.91;
export const BLOCKZONE_LIVE_WELL = { x: 390 - BF_VIEW.width * SCALE - 1, y: 844 - BF_VIEW.height * SCALE - 6, scale: SCALE };
/** Where Blockzone's own look stands the squares at that size: the rail beside it is a row for a row. */
const LAYOUT = blockzoneLayout(BF_VIEW.width * SCALE, BF_VIEW.height * SCALE);
const MINI = 5;

const WARM = "#FFB02E";
const HOT = "#FF5A5A";
const FONT = "system-ui, sans-serif";

export interface BlockzoneLiveView {
  mine: BlockzoneSeat;
  theirs: BlockzoneSeat;
  /** The ticks each side is drawn at: this player's now, the other's as last known. */
  tick: number;
  theirTick: number;
  /** Both players' points: the settled ones, then the stored ones. */
  points: readonly [number, number];
  /** Seconds left; null in extra time, where the next row cleared wins. */
  seconds: number | null;
  /** The other player isn't connected. */
  away: boolean;
}

/**
 * What a phone draws of the match: the player's own well at this very moment, the other player's as last known, so nothing
 * they do is drawn before it has happened. Someone watching sees seat 0's well as their own, both as last known.
 */
export class BlockzoneLiveCamera {
  private readonly lag: FieldLag<BlockzoneLiveState>;
  private final: BlockzoneLiveState | null = null;
  constructor(private readonly phone: FieldPhone<BlockzoneLiveState>, private readonly tuning: BlockzoneLiveTuning = BLOCKZONE_LIVE_TUNING) {
    this.lag = new FieldLag(phone, (p) => (p.seat >= 0 ? 1 - p.seat : (p.known[0] ?? 0) <= (p.known[1] ?? 0) ? 0 : 1));
  }

  /** The match as it ended. The phone's own settled game stops a moment short of it, so the last wells come from the record. */
  private ended(): BlockzoneLiveState | null {
    const { phone } = this;
    const record = phone.done?.record;
    if (record) this.final ??= replayFieldRecord(phone.game, Number.parseInt(record, 10), phone.setup, record).state;
    return this.final;
  }

  view(now: number): BlockzoneLiveView | null {
    const { phone, tuning } = this;
    const { settled } = phone;
    if (!settled) return null;
    const me = phone.seat === 1 ? 1 : 0;
    const them = me ? 0 : 1;
    const lag = this.lag.lag(now);
    const late = phone.at(phone.time(now) - lag, now)!;
    const end = phone.done ? (this.ended() ?? settled) : null;
    const last = end ?? (phone.seat < 0 ? late : phone.at(phone.time(now), now)!);
    const other = end ?? late;
    const points = phone.done?.result?.points ?? settled.seats.map((s) => s.score);
    return {
      mine: last.seats[me], theirs: other.seats[them], tick: last.tick, theirTick: other.tick, points: [points[me]!, points[them]!],
      seconds: last.extra ? null : Math.max(0, Math.ceil(tuning.seconds - last.tick / TICKS_PER_SECOND)), away: phone.phase === "playing" && (phone.known[them] ?? 0) < 0,
    };
  }
}

/** A page point to the own well's coordinates (hands.ts), from this view's. */
export function blockzoneLiveToWell(x: number, y: number): { x: number; y: number } {
  return { x: (x - BLOCKZONE_LIVE_WELL.x) / SCALE, y: (y - BLOCKZONE_LIVE_WELL.y) / SCALE };
}

/** Waiting rows as a stack on `floor`, a square a row. */
function rail(ctx: CanvasRenderingContext2D, seat: BlockzoneSeat, tick: number, warn: number, x: number, floor: number, cell: number, width: number): void {
  let y = floor;
  for (const w of seat.waiting) {
    const left = Math.max(0, w.at - tick);
    const share = 1 - Math.min(1, left / warn);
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
export function drawBlockzoneLive(ctx: CanvasRenderingContext2D, v: BlockzoneLiveView, pressed?: BfView, T: BlockzoneLiveTuning = BLOCKZONE_LIVE_TUNING): void {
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
  rail(ctx, v.theirs, v.theirTick, T.warnTicks, 320, 8 + BF_H * MINI, MINI, 6);
  text(v.away ? "Them (away)" : "Them", 312, 18, 13, "#FF9A8C", "right");
  text(`${v.theirs.well.lines} rows`, 312, 38, 15, "#FFFFFF", "right");
  text(`${v.points[1]} pts`, 312, 58, 13, "#A9B8CF", "right");
  text(`sent ${v.theirs.sent}`, 312, 78, 13, "#A9B8CF", "right");
  text("You", 12, 18, 13, "#5EE0A0");
  text(`${v.mine.well.lines} rows`, 12, 38, 15);
  text(`${v.points[0]} pts`, 12, 58, 13, "#A9B8CF");
  text(`sent ${v.mine.sent}`, 12, 78, 13, "#A9B8CF");
  if (v.seconds === null) text("Next row wins", 170, 42, 22, HOT, "center");
  else text(String(v.seconds), 170, 42, 36, v.seconds <= 10 ? HOT : "#FFFFFF", "center");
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
  drawBlockfall(ctx, { ...v.mine.well, pts: v.points[0] }, { width: BF_VIEW.width * scale, height: BF_VIEW.height * scale }, pressed);
  ctx.restore();
  const cell = LAYOUT.s;
  const top = y + LAYOUT.y;
  ctx.fillStyle = "#09132B";
  ctx.fillRect(6, top, 22, BF_H * cell);
  rail(ctx, v.mine, v.tick, T.warnTicks, 6, top + BF_H * cell, cell, 22);
  ctx.strokeStyle = coming ? WARM : "#38687B";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(5, top - 1, 24, BF_H * cell + 2);
}
