/**
 * Cue Ball's plain pieces round the table on poolRev 9 (23 Dec 2026; display only): the corner map behind the white, the
 * tray of your seven and the black, and the power gauge. Drawn after the signed mockup (sports round 6): the table's plan
 * in its frame, potted balls as gold dots, the gauge lit by the pull.
 */
import { POOL_BLACK, POOL_CB, POOL_CL, POOL_CR, POOL_CT, POOL_CUE, POOL_POCKETS, POOL_SET_SPOTS, POOL_SPOTS, poolShownId, type PoolState } from "./pool";
import { drawPoolBallAt, poolAimGuide, poolBallColour, type PoolAim } from "./pool.renderer";

const GOLD = "#F2C75C";
/** The plan's frame round the cloth (world px). */
const RIM = 26;
export const POOL_MAP_W = POOL_CR - POOL_CL + 2 * RIM;
export const POOL_MAP_H = POOL_CB - POOL_CT + 2 * RIM;

/** The table from above in the corner while the view is behind the white: every ball, and the aim line the view shows. */
export function drawPoolMap(ctx: CanvasRenderingContext2D, w: number, h: number, s: PoolState, aim: PoolAim | null): void {
  ctx.clearRect(0, 0, w, h);
  const k = Math.min(w / POOL_MAP_W, h / POOL_MAP_H);
  ctx.save();
  ctx.scale(k, k);
  ctx.translate(RIM - POOL_CL, RIM - POOL_CT);
  ctx.fillStyle = "#4A2413";
  ctx.beginPath();
  ctx.roundRect(POOL_CL - RIM, POOL_CT - RIM, POOL_MAP_W, POOL_MAP_H, 18);
  ctx.fill();
  ctx.strokeStyle = "rgba(226,170,100,0.55)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "#1C7046";
  ctx.fillRect(POOL_CL - 6, POOL_CT - 6, POOL_CR - POOL_CL + 12, POOL_CB - POOL_CT + 12);
  ctx.fillStyle = "#050505";
  for (const p of POOL_POCKETS) {
    ctx.beginPath();
    ctx.arc(p.x / 256, p.y / 256, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  const guide = aim ? poolAimGuide(s, aim) : null;
  const cue = s.balls.find((b) => b.id === POOL_CUE && !b.down);
  if (guide && cue) {
    const line = (x0: number, y0: number, x1: number, y1: number, colour: string, width: number) => {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };
    line(cue.x / 256, cue.y / 256, guide.hit.x, guide.hit.y, "#FFFFFF", 4);
    if (guide.ball) line(guide.ball.x0, guide.ball.y0, guide.ball.x1, guide.ball.y1, GOLD, 5);
  }
  const set = s.set ?? POOL_SET_SPOTS;
  for (const b of s.balls) {
    if (b.down) continue;
    const id = b.id === POOL_CUE ? POOL_CUE : poolShownId(b.id, set);
    const x = b.x / 256;
    const y = b.y / 256;
    ctx.fillStyle = poolBallColour(id);
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();
    if (id >= 9) {
      ctx.fillStyle = "#FBFAF5";
      ctx.fillRect(x - 10.5, y - 4, 21, 8);
    }
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}

/** The tray (CSS px): your seven and the black, each a gold dot once it is down. */
export function drawPoolTray(ctx: CanvasRenderingContext2D, w: number, h: number, s: PoolState): void {
  ctx.clearRect(0, 0, w, h);
  ctx.beginPath();
  ctx.roundRect(1, 1, w - 2, h - 2, (h - 2) / 2);
  ctx.fillStyle = "#120C0A";
  ctx.fill();
  ctx.strokeStyle = "rgba(226,170,100,0.6)";
  ctx.lineWidth = 1;
  ctx.stroke();
  const n = POOL_SPOTS + 1;
  const step = (w - 14) / n;
  const r = Math.min(step / 2 - 1, h / 2 - 5);
  const set = s.set ?? POOL_SET_SPOTS;
  for (let i = 0; i < n; i++) {
    const id = i < POOL_SPOTS ? i + 1 : POOL_BLACK;
    const x = 7 + step * (i + 0.5);
    if (!s.balls.find((b) => b.id === id)?.down) {
      drawPoolBallAt(ctx, poolShownId(id, set), x, h / 2, r);
      continue;
    }
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.beginPath();
    ctx.arc(x, h / 2, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(x, h / 2, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The gauge (CSS px): bars lit left to right by the power the cue is pulled to. */
export function drawPoolGauge(ctx: CanvasRenderingContext2D, w: number, h: number, power: number): void {
  ctx.clearRect(0, 0, w, h);
  const top = h / 2 - 9;
  ctx.beginPath();
  ctx.roundRect(1, top, w - 2, 18, 9);
  ctx.fillStyle = "#120C0A";
  ctx.fill();
  ctx.strokeStyle = "rgba(226,170,100,0.6)";
  ctx.lineWidth = 1;
  ctx.stroke();
  const n = 14;
  const step = (w - 14) / n;
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = power > 0 && power * n > i ? GOLD : "rgba(255,255,255,0.14)";
    ctx.fillRect(7 + i * step + 0.5, top + 4, Math.max(1, step - 1.4), 10);
  }
}
