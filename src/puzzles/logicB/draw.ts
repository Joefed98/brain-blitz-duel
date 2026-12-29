/** Small drawing helpers for the Logic puzzles' backgrounds and finishes (src/puzzles/logicB/). Display only. */

/** A repeatable run of numbers from 0 to 1 for art (never for a deal). */
export function artRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Stop = readonly [number, string];

export function fillStops(ctx: CanvasRenderingContext2D, y0: number, y1: number, stops: readonly Stop[], w: number): void {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, colour] of stops) g.addColorStop(at, colour);
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, w, y1 - y0);
}

/** A soft round light: `rgb` as "r g b". */
export function glow(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, alpha: number, ry = r): void {
  if (r <= 0 || alpha <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / r);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgb(${rgb} / ${alpha})`);
  g.addColorStop(0.3, `rgb(${rgb} / ${alpha * 0.55})`);
  g.addColorStop(0.65, `rgb(${rgb} / ${alpha * 0.16})`);
  g.addColorStop(1, `rgb(${rgb} / 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

/** Fine grain over a painted area: faint light and dark specks, one to three in a hundred px. */
export function grain(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, alpha = 0.05, per = 0.022): void {
  const r = artRandom(seed);
  const n = Math.min(14_000, Math.round(w * h * per));
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = r() < 0.5 ? `rgb(255 255 255 / ${(alpha * (0.3 + r() * 0.7)).toFixed(3)})` : `rgb(0 0 0 / ${(alpha * (0.3 + r() * 0.9)).toFixed(3)})`;
    ctx.fillRect(x + Math.floor(r() * w), y + Math.floor(r() * h), 1, 1);
  }
}

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
/** How far `v` is between two points in time, 0 to 1. */
export const span = (v: number, from: number, to: number): number => clamp01((v - from) / (to - from));
export const easeOut = (t: number): number => 1 - (1 - t) ** 3;
export const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** Out past the mark and back. */
export const spring = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2 ** (-9 * t) * Math.sin((t * 8 - 0.75) * ((2 * Math.PI) / 3)));
