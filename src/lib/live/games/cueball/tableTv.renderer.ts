/** Cue Ball live on the room's TV: the table on its side, framed in the shooter's colour, and their shot clock under it. Display only. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import { POOL_H, POOL_W } from "@/lib/arcade/pool";
import { drawPool } from "@/lib/arcade/pool.renderer";
import type { Watched } from "../../field/watch";
import { opened } from "../opener";
import { cueBallDrawn } from "./drawn";
import type { CueBallLiveState } from "./game";
import { drawLag } from "./marks.renderer";
import { CUE_BALL_LIVE_TUNING as T } from "./tuning";

const GONE = "#8B95B2";
const HURRY = "#FF6A60";
/** The shot clock's bar and the room it takes under the table, as shares of the picture's height. */
const BAR = 0.018;
const FOOT = 0.05;

/** `tops`: the lag's furthest points, kept by the caller between frames. */
export function drawCueBallTv(ctx: CanvasRenderingContext2D, { a, quiet, count, over }: Watched<CueBallLiveState>, inks: readonly [string, string], tops: [number, number], { width, height }: { width: number; height: number }): void {
  const { play } = a;
  const on = opened(a);
  const shooter = on ? play.turn : a.opener.first;
  const ink = shooter === null ? null : quiet[shooter] !== null ? GONE : inks[shooter]!;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#0E0703";
  ctx.fillRect(0, 0, width, height);
  const room = height * (1 - FOOT);
  // Practice's table stands up; a TV is wide, so it lies with its foot to the right.
  const k = Math.min(width / POOL_H, room / POOL_W);
  ctx.save();
  ctx.translate(width / 2, room / 2);
  ctx.rotate(Math.PI / 2);
  ctx.scale(k, k);
  ctx.translate(-POOL_W / 2, -POOL_H / 2);
  const s = cueBallDrawn(a, 0);
  drawPool(ctx, s, null);
  if (!on) drawLag(ctx, a, a, 0, tops, null, inks);
  else tops[0] = tops[1] = Infinity;
  ctx.restore();
  if (!ink) return;
  const edge = height * 0.008;
  ctx.strokeStyle = ink;
  ctx.lineWidth = edge;
  ctx.strokeRect(edge / 2, edge / 2, width - edge, room - edge);
  if (!on || play.moving || over || count > 0) return;
  const left = Math.max(0, 1 - (play.tick - play.since) / (T.shotSeconds * TICKS_PER_SECOND));
  const bar = height * BAR;
  const y = height - bar;
  ctx.fillStyle = "#33405C";
  ctx.beginPath();
  ctx.roundRect(0, y, width, bar, bar / 2);
  ctx.fill();
  ctx.fillStyle = left <= 0.25 && ink !== GONE ? HURRY : ink;
  ctx.beginPath();
  ctx.roundRect(0, y, Math.max(bar, width * left), bar, bar / 2);
  ctx.fill();
}
