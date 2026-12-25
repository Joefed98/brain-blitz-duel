/**
 * Pictures the five Joulz looks paint once and lay down many times (the December 2026 looks build): a glow of many soft
 * strokes costs one drawing and then a copy. Presentation only: what is kept is a drawing, never anything the sim reads.
 */
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";
import { clamp01, sprite, type Ctx } from "./joulzArt.renderer";

export interface KeptBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * A kept picture, `ratio` px to the unit, laid down pixel for pixel: no resampling, which is most of what a big one costs.
 * `parts` (units, in the picture) are the only places it has anything; left out, all of it.
 */
export function lay(c: Ctx, art: ArtCanvas, x: number, y: number, ratio: number, parts?: readonly KeptBox[]): void {
  const m = typeof c.getTransform === "function" ? c.getTransform() : null;
  // Any other scale, or a turned canvas: drawn to size as usual.
  if (!m || m.b || m.c || Math.abs(m.a - ratio) > ratio * 0.01 || Math.abs(m.d - ratio) > ratio * 0.01) {
    c.drawImage(art as CanvasImageSource, x, y, art.width / ratio, art.height / ratio);
    return;
  }
  c.save();
  c.setTransform(1, 0, 0, 1, Math.round(m.a * x + m.e), Math.round(m.d * y + m.f));
  if (!parts) c.drawImage(art as CanvasImageSource, 0, 0);
  else
    for (const b of parts) {
      const x0 = Math.max(0, Math.floor(b.x * ratio));
      const y0 = Math.max(0, Math.floor(b.y * ratio));
      const w = Math.min(art.width, Math.ceil((b.x + b.w) * ratio)) - x0;
      const h = Math.min(art.height, Math.ceil((b.y + b.h) * ratio)) - y0;
      if (w > 0 && h > 0) c.drawImage(art as CanvasImageSource, x0, y0, w, h, x0, y0, w, h);
    }
  c.restore();
}

/** A picture that changes a few times a second at most: one canvas a slot, painted again only when `key` moves on. */
const kept = new Map<string, { key: string; canvas: ArtCanvas }>();
/** Lightning's pictures take turns: one new one a frame, the others hold their last shape until the next. */
let painted = false;
/** Called as a frame starts. */
export function newBolts(): void {
  painted = false;
}
export function boltsIn(c: Ctx, box: KeptBox, slot: string, key: string, a: number, unit: number, paint: (g: Ctx) => void): void {
  const was = kept.get(slot);
  const full = `${Math.ceil(box.w * unit)}:${Math.ceil(box.h * unit)}:`;
  if (painted && a > 0.01 && was?.key.startsWith(full) && was.key !== full + key) {
    c.save();
    c.globalAlpha = clamp01(a);
    lay(c, was.canvas, box.x, box.y, unit);
    c.restore();
    return;
  }
  if (a > 0.01 && was?.key !== full + key) painted = true;
  keepIn(c, box, slot, key, a, unit, paint);
}
export function keepIn(c: Ctx, box: KeptBox, slot: string, key: string, a: number, unit: number, paint: (g: Ctx) => void): void {
  if (a <= 0.01) return;
  const w = Math.ceil(box.w * unit);
  const h = Math.ceil(box.h * unit);
  const full = `${w}:${h}:${key}`;
  const was = kept.get(slot);
  c.save();
  c.globalAlpha = clamp01(a);
  if (was?.key === full) lay(c, was.canvas, box.x, box.y, unit);
  else {
    const same = was?.canvas.width === w && was.canvas.height === h;
    const canvas = same ? was.canvas : artCanvas(w, h);
    const g = canvas && (artContext(canvas) as Ctx | null);
    if (canvas && g && typeof c.drawImage === "function") {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, w, h);
      g.setTransform(unit, 0, 0, unit, -box.x * unit, -box.y * unit);
      g.globalAlpha = 1;
      paint(g);
      kept.set(slot, { key: full, canvas });
      lay(c, canvas, box.x, box.y, unit);
    } else paint(c);
  }
  c.restore();
}
/** A picture kept for good, laid down pixel for pixel. */
export function stamp(c: Ctx, key: string, x: number, y: number, w: number, h: number, paint: (g: Ctx) => void, unit: number): void {
  const art = sprite(key, w, h, paint, unit);
  if (art && typeof c.drawImage === "function") return lay(c, art, x, y, unit);
  c.save();
  c.translate(x, y);
  paint(c);
  c.restore();
}
