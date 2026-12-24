/**
 * The signed looks' shared drawing (Sports A, Dec 2026; display only): pieces cut from the signed mock-ups' own scenes
 * (scripts/looks-art/sports-a/) hung on their anchors, and the light a finish adds. Never read by a sim.
 */
type Ctx = CanvasRenderingContext2D;

/** A canvas, and how much of its foot lies under the phone's home bar: scenery only, all that is tapped or watched stands above it. */
export interface LookSize {
  width: number;
  height: number;
  foot?: number;
}
export const footed = (size: LookSize, view: { foot?: number }): LookSize => ({ width: size.width, height: size.height, foot: view.foot ?? 0 });

/** On the sheet: x, y, w, h; then the corner's place from the piece's anchor and its size, in px of the signed 390 px screen. */
export type KitPiece = readonly [number, number, number, number, number, number, number, number];

/** Draws a piece with its anchor at (x, y), `s` px to a signed px. */
export function kitDraw(ctx: Ctx, img: CanvasImageSource, p: KitPiece, x: number, y: number, s: number, sy = s): void {
  ctx.drawImage(img, p[0], p[1], p[2], p[3], x + p[4] * s, y + p[5] * sy, p[6] * s, p[7] * sy);
}

/** Only the rows of a piece from signed y `y0` to `y1` (measured from its anchor), moved `dx` signed px across. */
export function kitRows(ctx: Ctx, img: CanvasImageSource, p: KitPiece, x: number, y: number, s: number, y0: number, y1: number, dx = 0): void {
  const a = Math.max(y0, p[5]);
  const b = Math.min(y1, p[5] + p[7]);
  if (b <= a) return;
  const k = p[3] / p[7];
  ctx.drawImage(img, p[0], p[1] + (a - p[5]) * k, p[2], (b - a) * k, x + (p[4] + dx) * s, y + a * s, p[6] * s, (b - a) * s);
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
/** 0 before a, 1 after b, eased between. */
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));

/** A soft round light added to the picture (`rgb` as "r,g,b"). */
export function lightAt(ctx: Ctx, x: number, y: number, r: number, rgb: string, alpha: number, ry = r): void {
  if (alpha <= 0.004 || r <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.translate(x, y);
  ctx.scale(1, ry / r);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.35, `rgba(${rgb},${alpha * 0.42})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

/** A shaft of light from a small source spreading down (`w0` wide at the top, `w1` at the foot). */
export function beam(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, rgb: string, alpha: number): void {
  if (alpha <= 0.004) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  for (const k of [1, 0.6, 0.3]) {
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(x0 - w0 * k, y0);
    ctx.lineTo(x0 + w0 * k, y0);
    ctx.lineTo(x1 + w1 * k, y1);
    ctx.lineTo(x1 - w1 * k, y1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/** A loss's light: the picture goes to dusk, most at the top and the foot, `k` 0 to 1; `keep` stays nearly lit. */
export function dusk(ctx: Ctx, w: number, h: number, k: number, keep?: { x: number; y: number; r: number; ry?: number; k?: number }, rgb = "10,17,40", most = 0.64, least = 0.42): void {
  if (k <= 0) return;
  if (keep) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.ellipse(keep.x, keep.y, keep.r, keep.ry ?? keep.r, 0, 0, Math.PI * 2);
    ctx.clip("evenodd");
    dusk(ctx, w, h, k, undefined, rgb, most, least);
    ctx.restore();
    ctx.fillStyle = `rgba(${rgb},${least * k * (keep.k ?? 0.35)})`;
    ctx.beginPath();
    ctx.ellipse(keep.x, keep.y, keep.r + 0.5, (keep.ry ?? keep.r) + 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, `rgba(${rgb},${most * k})`);
  g.addColorStop(0.45, `rgba(${rgb},${least * k})`);
  g.addColorStop(1, `rgba(${rgb},${most * k})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** A thin ring of light opening out. */
export function lightRing(ctx: Ctx, x: number, y: number, r: number, rgb: string, alpha: number, w: number): void {
  if (alpha <= 0.004 || r <= 0) return;
  ctx.save();
  for (const [k, a] of [[7, 0.12], [3, 0.3], [1, 0.9]] as const) {
    ctx.strokeStyle = `rgba(${rgb},${alpha * a})`;
    ctx.lineWidth = w * k;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** A spare canvas for a shape's outline (null where there is none: the caller draws without it). */
let makeSpare: ((w: number, h: number) => HTMLCanvasElement) | null = null;
/** Scripts only (Bun has no document): how to make a spare canvas. */
export function setSpareCanvasForShots(make: ((w: number, h: number) => HTMLCanvasElement) | null): void {
  makeSpare = make;
}
export function spareCanvas(w: number, h: number): HTMLCanvasElement | null {
  if (makeSpare) return makeSpare(w, h);
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

/** A soft dark patch under something standing on a floor. */
export function shadeAt(ctx: Ctx, x: number, y: number, rx: number, ry: number, alpha: number, rgb = "14,6,2"): void {
  if (alpha <= 0.004 || rx <= 0 || ry <= 0) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(${rgb},${alpha})`);
  g.addColorStop(0.55, `rgba(${rgb},${alpha * 0.55})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}
