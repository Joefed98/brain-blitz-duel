/**
 * Pieces that are not moving, kept as one picture (December 2026 looks; display only). `key` must name everything the
 * picture depends on. The first frame of a new key paints straight onto the canvas; from the second the same paint goes
 * into this slot's own layer, at the canvas's own size and transform, and is copied: the same pixels for a fraction of a
 * slow phone's frame. Unlike cache.renderer.ts `deviceLayer`, which suits scenery that hardly ever changes, a slot reuses
 * one surface, so a board that changes with every move allocates nothing and never pushes the scenery out.
 * Paint with the context's default alpha and compositing. Where there is no offscreen canvas or transform it just paints.
 */
import { artCanvas, artContext, type ArtCanvas } from "./cache.renderer";

type Ctx = CanvasRenderingContext2D;
interface Slot {
  last: string;
  had: string;
  layer: ArtCanvas | null;
}
const slots = new WeakMap<object, Map<string, Slot>>();

export function steadyLayer(ctx: Ctx, slot: string, key: string, paint: (c: Ctx) => void): void {
  const canvas = (ctx as { canvas?: { width: number; height: number } }).canvas;
  const t = typeof ctx.getTransform === "function" ? ctx.getTransform() : null;
  if (!canvas || !t || !(canvas.width > 0) || !(canvas.height > 0)) return paint(ctx);
  let mine = slots.get(ctx);
  if (!mine) slots.set(ctx, (mine = new Map()));
  let s = mine.get(slot);
  if (!s) mine.set(slot, (s = { last: "", had: "", layer: null }));
  const id = `${key}|${canvas.width}x${canvas.height}|${t.a},${t.b},${t.c},${t.d},${t.e},${t.f}`;
  const again = s.last === id;
  s.last = id;
  if (!again) return paint(ctx);
  if (s.had !== id) {
    if (!s.layer || s.layer.width !== canvas.width || s.layer.height !== canvas.height) s.layer = artCanvas(canvas.width, canvas.height);
    const c = s.layer && (artContext(s.layer) as Ctx | null);
    if (!c) return paint(ctx);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.setTransform(t);
    c.save();
    paint(c);
    c.restore();
    s.had = id;
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(s.layer as CanvasImageSource, 0, 0);
  ctx.restore();
}
