/**
 * Ascend's two signed finishes, behind and in front of the coins (December 2026). Win: the last coin's light runs from coin
 * to coin until every one shines, in rays from where it was tapped. Loss: the clock empties, the coins left ring blue, then
 * (the coins themselves are moved by AscendClimb) everything lines up in order. Display only; `p` runs 0 to 1, 1 is settled.
 */
export interface FinishCoin {
  x: number;
  y: number;
  found: boolean;
}
export interface FinishScene {
  coins: readonly FinishCoin[];
  size: number;
  w: number;
  h: number;
  /** The coin the light starts from (the last one tapped). */
  last: number;
  /** The reshuffle dial's strip over the coins, px (0 without one). */
  strip: number;
}
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ramp = (p: number, a: number, b: number) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };
const GOLD = "255, 196, 84", BLUE = "111, 227, 247";
type Ctx = CanvasRenderingContext2D;

function halo(c: Ctx, x: number, y: number, r: number, rgb: string, alpha: number, from = 0) {
  if (alpha <= 0.004 || r <= 0) return;
  const g = c.createRadialGradient(x, y, r * from, x, y, r);
  g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
  g.addColorStop(1, `rgba(${rgb}, 0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

/** Light upwards from (x, y): `half` px either side at its foot, out to the two angles (radians from straight up), gone by `far`. */
function beam(c: Ctx, x: number, y: number, half: number, from: number, to: number, far: number, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, far);
  for (const [at, share] of [[0, 1], [0.25, 0.86], [0.42, 0.55], [0.6, 0.42], [0.78, 0.26], [1, 0]] as const) g.addColorStop(at, `rgba(${GOLD}, ${alpha * share})`);
  c.beginPath();
  c.moveTo(x - half, y);
  c.lineTo(x - half + Math.sin(from) * far * 1.2, y - Math.cos(from) * far * 1.2);
  c.lineTo(x + half + Math.sin(to) * far * 1.2, y - Math.cos(to) * far * 1.2);
  c.lineTo(x + half, y);
  c.closePath();
  c.fillStyle = g;
  c.fill();
}

/** When each coin lights (0 to 1): the nearest to the last tap first. */
function lit(scene: FinishScene, i: number, p: number): number {
  const a = scene.coins[scene.last]!, b = scene.coins[i]!, d = Math.hypot(a.x - b.x, a.y - b.y) / Math.hypot(scene.w, scene.h);
  return ramp(p, 0.05 + d * 0.42, 0.13 + d * 0.42);
}
/** The four rays' middles, radians either side of straight up. */
const RAYS = [-0.35, -0.12, 0.12, 0.345] as const;

export function drawAscendWinBack(c: Ctx, scene: FinishScene, p: number) {
  const { w, h, size } = scene, from = scene.coins[scene.last]!, up = from.y > h * 0.4;
  const light = ramp(p, 0.08, 0.4) * (1 - 0.42 * ramp(p, 0.62, 0.86)), far = Math.max(from.y, h - from.y) * 1.03;
  // The rays stand straight up from a low coin, and hang from a high one.
  c.save();
  c.translate(from.x, from.y);
  if (!up) c.scale(1, -1);
  beam(c, 0, 0, size * 0.08, -0.63, 0.6, far, 0.62 * light);
  for (const at of RAYS) beam(c, 0, 0, size * 0.11, at - 0.026, at + 0.026, far, 0.42 * light);
  c.restore();
  halo(c, from.x, from.y, size * 3, GOLD, 0.62 * light);
  // The ripple's three rings.
  const wave = clamp((p - 0.05) / 0.62), fade = ramp(p, 0.04, 0.1) * (1 - ramp(p, 0.56, 0.72));
  if (fade > 0) for (const [k, wide, alpha] of [[1, 3, 1], [1.065, 1.4, 0.6], [1.17, 1.2, 0.35]] as const) {
    c.beginPath();
    c.arc(from.x, from.y, size * 0.5 + size * 2.5 * wave * k, 0, Math.PI * 2);
    c.lineWidth = wide;
    c.strokeStyle = `rgba(255, 205, 96, ${alpha * fade})`;
    c.stroke();
  }
  scene.coins.forEach((coin, i) => halo(c, coin.x, coin.y, size * 0.84, GOLD, 0.46 * lit(scene, i, p) * (1 - 0.25 * ramp(p, 0.62, 0.86)), 0.3));
}

export function drawAscendWinFront(c: Ctx, scene: FinishScene, p: number) {
  const { size } = scene, settle = ramp(p, 0.62, 0.86);
  const strike = Math.sin(Math.PI * ramp(p, 0.25, 0.56));
  scene.coins.forEach((coin, i) => {
    const last = i === scene.last, on = lit(scene, i, p), flash = on * (1 - ramp(p, 0.5, 0.7));
    if (!last && (i * 7) % 24 >= 7) {
      // Every coin glints once as the light passes.
      const t = clamp((on - 0.1) / 0.9), glint = Math.sin(Math.PI * t) * flash;
      halo(c, coin.x, coin.y, size * 0.5, "255, 246, 200", 0.5 * glint);
      return;
    }
    const x = coin.x - size * (last ? 0 : 0.06), y = coin.y - size * (last ? 0.42 : 0.41), half = size * (last ? 1.3 + 0.4 * strike : 0.56) * (1 - 0.42 * settle), a = on * (1 - 0.3 * settle);
    // The last coin's light washes over its own number while it is brightest.
    if (last) halo(c, x, coin.y - size * 0.12, size * 0.72, "255, 210, 100", 0.76 * on * (1 - 0.74 * settle));
    else halo(c, x, y - size * 0.06, size * 0.31 * (1 - 0.35 * settle), "255, 214, 110", 0.8 * a);
    const g = c.createLinearGradient(x - half, 0, x + half, 0);
    g.addColorStop(0, "rgba(255, 255, 255, 0)");
    g.addColorStop(0.5, `rgba(255, 255, 255, ${0.85 * a})`);
    g.addColorStop(1, "rgba(255, 255, 255, 0)");
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x, y, half, size * (last ? 0.045 : 0.03), 0, 0, Math.PI * 2);
    c.fill();
  });
}

/** How far the coins are towards their places in the line (0 to 1). */
export const ascendLineUp = (p: number, i: number, count: number) => ramp(p, 0.5 + (i / count) * 0.14, 0.7 + (i / count) * 0.14);

export function drawAscendLossBack(c: Ctx, scene: FinishScene, p: number) {
  const { w, h, size } = scene, dim = ramp(p, 0, 0.14) * (1 - ramp(p, 0.5, 0.72)), line = ramp(p, 0.55, 0.84);
  if (dim > 0) {
    c.fillStyle = `rgba(3, 7, 15, ${0.46 * dim})`;
    // The dial's strip keeps its light (signed).
    c.fillRect(0, scene.strip, w, h - scene.strip);
  }
  if (line > 0) {
    const g = c.createRadialGradient(w * 0.42, h * 0.42, 0, w * 0.42, h * 0.42, h * 0.62);
    g.addColorStop(0, `rgba(38, 60, 94, ${0.95 * line})`);
    g.addColorStop(0.55, `rgba(28, 44, 72, ${0.85 * line})`);
    g.addColorStop(1, `rgba(13, 21, 41, ${0.8 * line})`);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
  // Two beats of blue rings round each coin the clock ran out on.
  const beat = ramp(p, 0.06, 0.2) * (1 - ramp(p, 0.48, 0.58)), swell = 0.985 + 0.035 * Math.sin(p * Math.PI * 9);
  const oneLeft = scene.coins.reduce((n, coin) => coin.found ? n : n + 1, 0) === 1;
  for (const coin of scene.coins) {
    if (coin.found) {
      halo(c, coin.x, coin.y, size * 0.86, GOLD, 0.16 * line, 0.4);
      continue;
    }
    if (oneLeft) halo(c, coin.x, coin.y, size * 0.86, GOLD, 0.46 * line, 0.4);
    if (beat <= 0) continue;
    halo(c, coin.x, coin.y, size * 0.95, BLUE, 0.42 * beat, 0.45);
    for (const [k, wide, alpha] of [[0.595, 3.2, 1], [0.735, 1.4, 0.55], [0.96, 1.2, 0.36]] as const) {
      c.beginPath();
      c.arc(coin.x, coin.y, size * k * (k > 0.6 ? swell : 1), 0, Math.PI * 2);
      c.lineWidth = wide;
      c.strokeStyle = `rgba(${BLUE}, ${alpha * beat})`;
      c.stroke();
    }
  }
}
