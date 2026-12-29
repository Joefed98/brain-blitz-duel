/**
 * Cue Ball's plain pieces round the table on poolRev 9 (23 Dec 2026; display only): the corner map behind the white, the
 * tray of your seven and the black, and the power gauge. Drawn after the signed mockup (sports round 6): the table's plan
 * in its frame, potted balls as gold dots, the gauge lit by the pull.
 */
import { POOL_BLACK, POOL_CB, POOL_CL, POOL_CR, POOL_CT, POOL_CUE, POOL_H, POOL_POCKETS, POOL_SET_SPOTS, POOL_SPOTS, POOL_W, poolShownId, type PoolState } from "./pool";
import { paintPoolHallTable } from "./poolHall.renderer";
import { poolAimGuide, poolBallColour, type PoolAim } from "./pool.renderer";

const GOLD = "#F2C75C";
/** The plan's frame round the cloth (world px). */
const RIM = 34;
export const POOL_MAP_W = POOL_CR - POOL_CL + 2 * RIM;
export const POOL_MAP_H = POOL_CB - POOL_CT + 2 * RIM;

let planCache: HTMLCanvasElement | null = null;
/** The map's empty table, painted once. */
function planTable(): HTMLCanvasElement | null {
  if (planCache || typeof document === "undefined") return planCache;
  const c = document.createElement("canvas");
  c.width = POOL_W;
  c.height = POOL_H;
  const g = c.getContext("2d");
  if (!g) return null;
  paintPoolHallTable(g, true);
  return (planCache = c);
}

/** The table from above in the corner while the view is behind the white: every ball, and the aim line the view shows. */
export function drawPoolMap(ctx: CanvasRenderingContext2D, w: number, h: number, s: PoolState, aim: PoolAim | null, lit = 0): void {
  ctx.clearRect(0, 0, w, h);
  const k = Math.min(w / POOL_MAP_W, h / POOL_MAP_H);
  ctx.save();
  ctx.scale(k, k);
  ctx.translate(RIM - POOL_CL, RIM - POOL_CT);
  ctx.fillStyle = "#2B1712";
  ctx.beginPath();
  ctx.roundRect(POOL_CL - RIM, POOL_CT - RIM, POOL_MAP_W, POOL_MAP_H, 18);
  ctx.fill();
  const plan = planTable();
  if (plan) ctx.drawImage(plan, 0, 0, POOL_W, POOL_H);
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
  // The win's light, small, at every pocket.
  if (lit > 0.02) {
    ctx.globalCompositeOperation = "lighter";
    for (const p of POOL_POCKETS) glow(ctx, p.x / 256, p.y / 256, 62, 0.85 * lit);
  }
  ctx.restore();
}

function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, a: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,236,170,${a})`);
  g.addColorStop(0.35, `rgba(255,214,122,${a * 0.5})`);
  g.addColorStop(1, "rgba(255,214,122,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

/** A ball in the tray, plain as signed: its colour (a stripe's as a band round a white ball) under the hall's lamps. */
function trayBall(ctx: CanvasRenderingContext2D, id: number, x: number, y: number, r: number): void {
  const colour = id === POOL_BLACK ? "#07080D" : poolBallColour(id);
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = id > POOL_BLACK ? "#F4EFE2" : colour;
  ctx.fill();
  ctx.clip();
  if (id > POOL_BLACK) {
    ctx.fillStyle = colour;
    ctx.fillRect(x - r, y - r * 0.5, r * 2, r);
  }
  const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.3, r * 0.2, x, y, r);
  g.addColorStop(0, "rgba(255,255,255,0.1)");
  g.addColorStop(0.55, "rgba(0,0,0,0)");
  g.addColorStop(1, "rgba(0,0,0,0.5)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  // The lamps on it: the long one, its neighbour and the cloth's glint.
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath();
  ctx.roundRect(x - r * 0.62, y - r * 0.68, r * 0.52, r * 0.22, r * 0.06);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + r * 0.42, y - r * 0.5, r * 0.13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.beginPath();
  ctx.arc(x, y + r * 0.6, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(196,142,78,0.45)";
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
}

/** The tray (CSS px): your seven and the black, each a gold dot once it is down. */
export function drawPoolTray(ctx: CanvasRenderingContext2D, w: number, h: number, s: PoolState, lit = 0): void {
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
      trayBall(ctx, poolShownId(id, set), x, h / 2, r);
      continue;
    }
    if (id === POOL_BLACK) {
      // The black, down: its ball in the dark, one glint on it.
      const g = ctx.createRadialGradient(x + r * 0.2, h / 2 - r * 0.35, 0.5, x, h / 2, r);
      g.addColorStop(0, "#5C6168");
      g.addColorStop(0.35, "#191B20");
      g.addColorStop(1, "#050507");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, h / 2, r, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    // Down: a dark socket with a gold pin, thinly ringed.
    ctx.fillStyle = "#1D1310";
    ctx.beginPath();
    ctx.arc(x, h / 2, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(196,142,78,0.34)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
    glow(ctx, x, h / 2, r * (0.62 + 0.5 * lit), 0.75);
    ctx.fillStyle = "#FFE9B0";
    ctx.beginPath();
    ctx.arc(x, h / 2, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (lit > 0.02) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(1, 1, w - 2, h - 2, (h - 2) / 2);
    ctx.clip();
    ctx.globalCompositeOperation = "lighter";
    glow(ctx, w * 0.52, h * 0.4, w * 0.5, 0.42 * lit);
    ctx.restore();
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
