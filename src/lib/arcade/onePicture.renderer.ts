/**
 * One picture for the world and the margins round it (looks build, December 2026; display only). The signed flat views run
 * on past the world's box to the screen's edges; drawing the scene once on the margins' canvas (ArcadeArenaSlot's ambient,
 * which lies under the whole play area) and copying the box out of it costs half of drawing it on both.
 */
interface Beyond { ctx: CanvasRenderingContext2D; m: DOMMatrix; clipTop: number }

/**
 * Whether the box can be copied out of the margins' canvas: it is all on it, upright, and at least as sharp there as on
 * the world's own canvas. A weak phone's world canvas is far lighter than its margins' (arcadeCanvasRatio): it draws both.
 * A slow computer's is only a third lighter: one picture, made a third smaller as it is copied, is still the cheaper.
 */
export function holdsWorld(b: Beyond | null, ctx: CanvasRenderingContext2D, w: number, h: number, size: { width: number; height: number }): b is Beyond {
  if (!b) return false;
  const c = b.ctx.canvas, m = b.m, k = (ctx.getTransform().a * size.width) / w;
  return c.isConnected !== false && m.b === 0 && m.c === 0 && b.clipTop <= 0 && m.e >= -0.5 && m.f >= -0.5 && m.e + w * m.a <= c.width + 0.5 && m.f + h * m.d <= c.height + 0.5 && m.a / k > 0.98 && m.a / k < 1.4;
}

/** The box, copied out of the margins' canvas on to the world's, pixel for pixel (its corner on a whole pixel) so nothing softens. */
export function copyWorld(b: Beyond, ctx: CanvasRenderingContext2D, w: number, h: number, size: { width: number; height: number }): void {
  const t = ctx.getTransform(), c = b.ctx.canvas, W = Math.round(t.a * size.width), H = Math.round(t.d * size.height);
  const x = Math.max(0, Math.min(c.width - W, Math.round(b.m.e))), y = Math.max(0, Math.min(c.height - H, Math.round(b.m.f)));
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, Math.round(t.e), Math.round(t.f));
  if (Math.abs(w * b.m.a - W) < 1.5 && Math.abs(h * b.m.d - H) < 1.5) ctx.drawImage(c, x, y, W, H, 0, 0, W, H);
  else ctx.drawImage(c, b.m.e, b.m.f, w * b.m.a, h * b.m.d, 0, 0, W, H);
  ctx.restore();
}

/** A screen larger than any phone (the computer layout; ArcadeArenaSlot's AMBIENT_AREA), in CSS px. */
const LARGE = 500_000;
/** The world's canvas as it was left clear: which, its size then, and for how many frames. */
let clear: { canvas: HTMLCanvasElement; w: number; h: number; frames: number } | null = null;
/**
 * The world's box over one picture. The margins' canvas lies straight under the world's, so on the computer layout the
 * world's is left clear, its own ground too, and the picture shows through it: copying it there cost about 4 ms a frame.
 * Left alone while it is clear (a wipe is a repaint of its own), but wiped again each half second in case.
 */
export function showWorld(b: Beyond & { view: { left: number; right: number; top: number; bottom: number; scale: number } }, ctx: CanvasRenderingContext2D, w: number, h: number, size: { width: number; height: number }): void {
  const v = b.view, canvas = ctx.canvas;
  if ((v.right - v.left) * (v.bottom - v.top) * v.scale * v.scale <= LARGE) {
    opaque(ctx);
    copyWorld(b, ctx, w, h, size);
    return;
  }
  if (clear?.canvas === canvas && clear.w === canvas.width && clear.h === canvas.height && clear.frames++ < 30) return;
  if (canvas.style.background !== "transparent") canvas.style.background = "transparent";
  ctx.clearRect(0, 0, size.width, size.height);
  clear = { canvas, w: canvas.width, h: canvas.height, frames: 0 };
}

/** The world is drawn on its own canvas again: its ground is back. */
export function opaque(ctx: CanvasRenderingContext2D): void {
  if (clear?.canvas !== ctx.canvas) return;
  clear.canvas.style.background = "";
  clear = null;
}
