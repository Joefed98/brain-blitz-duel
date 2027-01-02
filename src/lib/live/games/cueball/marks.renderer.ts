/**
 * What Cue Ball live draws over the table, in the table's own px through whichever camera is up (Practice's 3D view, or the flat
 * table): the lag's two lanes and whites, and the ring round a white being put down. Everything else on the table is Practice's.
 */
import { POOL_CL, POOL_CR, POOL_CUE } from "@/lib/arcade/pool";
import { drawPoolBallAt, drawPoolCueStick, poolBallDrawRFor } from "@/lib/arcade/pool.renderer";
import { POOL_PRESENT } from "@/lib/arcade/poolV6.renderer";
import { LAG_X } from "./lag";
import type { CueBallLiveState } from "./game";
import { CUE_BALL_POOL_REV } from "./game";

/** The live games' two colours (--jz-live-you, --jz-live-them), as a canvas needs them. */
export const LIVE_INKS = ["#22E4FF", "#FF8657"] as const;
/** A ball in the header's rows, and the black's dot in a chart. */
export const ROW_INKS = { black: "#07080D", cream: "#F4EFE2", shine: "#FFFFFF" } as const;
const LANE_W = 40;

const on = (x: number, y: number) => POOL_PRESENT.toView?.(x, y) ?? { x, y };

/** `mine` and `theirs`: each half from the moment its own player is drawn at. `back`: how far this player's cue is drawn, px. */
export function drawLag(ctx: CanvasRenderingContext2D, mine: CueBallLiveState, theirs: CueBallLiveState, seat: number, tops: [number, number], back: number | null, inks: readonly [string, string] = LIVE_INKS): void {
  const r = poolBallDrawRFor(CUE_BALL_POOL_REV);
  const line = mine.opener.line / 256;
  ctx.save();
  const [l, e] = [on(POOL_CL + 26, line), on(POOL_CR - 26, line)];
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(l.x, l.y);
  ctx.lineTo(e.x, e.y);
  ctx.stroke();
  ctx.setLineDash([]);
  for (const who of [0, 1] as const) {
    const of = who === 0 ? seat : 1 - seat;
    const o = (who === 0 ? mine : theirs).opener;
    const b = o.whites[of]!;
    const [x, y] = [LAG_X[of]!, b.y / 256];
    tops[who] = o.struck[of] ? Math.min(tops[who], y) : line;
    const low = Math.max(line, y);
    const [a, c] = [on(x, tops[who]), on(x, low)];
    const edge = on(x + LANE_W / 2, tops[who]);
    const w = (edge.x - a.x) * 2;
    ctx.globalAlpha = 0.24;
    ctx.fillStyle = inks[who];
    ctx.beginPath();
    ctx.roundRect(a.x - w / 2, a.y - w / 2, w, c.y - a.y + w, w / 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    const p = on(x, y);
    if (who === 0 && back !== null) drawPoolCueStick(ctx, p.x, p.y, 0, -1, back);
    drawPoolBallAt(ctx, POOL_CUE, p.x, p.y, r);
    ring(ctx, p.x, p.y, r + 3.5, inks[who]);
  }
  ctx.restore();
}

function ring(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ink: string): void {
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

/** The white in hand: a ring round it with a mark each way it can go, red where it can't be put. */
export function drawInHand(ctx: CanvasRenderingContext2D, white: { x: number; y: number }, ink: string, free: boolean): void {
  const p = on(white.x / 256, white.y / 256);
  const r = poolBallDrawRFor(CUE_BALL_POOL_REV) + 9;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.6)";
  ctx.shadowBlur = 4;
  ring(ctx, p.x, p.y, r, free ? ink : "#FF4A4F");
  ctx.fillStyle = free ? ink : "#FF4A4F";
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const [ux, uy] = [Math.cos(a), Math.sin(a)];
    ctx.beginPath();
    ctx.moveTo(p.x + ux * (r + 10), p.y + uy * (r + 10));
    ctx.lineTo(p.x + ux * (r + 4) - uy * 5, p.y + uy * (r + 4) + ux * 5);
    ctx.lineTo(p.x + ux * (r + 4) + uy * 5, p.y + uy * (r + 4) - ux * 5);
    ctx.fill();
  }
  ctx.restore();
}
