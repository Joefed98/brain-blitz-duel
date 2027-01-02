/** The scenery that runs on under an Action game's play canvas, down to the screen's edge (`ActionEdge`). Display only. */
type Context = CanvasRenderingContext2D;

// A separate scenery-only canvas below the interactive stage. Its height
// comes from the actual clearance, including any extra safe-area space.
export const actionEdges = new WeakMap<HTMLCanvasElement, Context>();
export function sceneBottom(ctx: Context, W: number, H: number) {
  const layer = actionEdges.get(ctx.canvas)?.canvas;
  return layer ? H + (W * layer.height) / layer.width : H;
}
/**
 * The last of the picture turned over into that strip, light and dark and all, so the world runs on with no seam: for a race
 * whose ground moves under the camera. `layers`: what lies under the play canvas first (a 3D picture), then the canvas.
 * `hold` (reduced motion): the strip keeps its first picture, laid again if it is ever cleared.
 */
const held = new WeakMap<Context, HTMLCanvasElement>();
export function foldFoot(ctx: Context, size: { width: number; height: number }, layers: readonly HTMLCanvasElement[] = [ctx.canvas], hold = false): void {
  const strip = ctx.canvas ? actionEdges.get(ctx.canvas) : undefined;
  if (!strip) return;
  const { width, height } = strip.canvas;
  /** The strip's height as a share of the stage's. */
  const k = Math.min(1, (height * size.width) / width / size.height);
  strip.save();
  strip.setTransform(1, 0, 0, -1, 0, height);
  strip.globalCompositeOperation = "source-over";
  strip.globalAlpha = 1;
  strip.clearRect(0, 0, width, height);
  const kept = held.get(strip);
  if (hold && kept?.width === width && kept.height === height) {
    strip.setTransform(1, 0, 0, 1, 0, 0);
    strip.drawImage(kept, 0, 0);
    strip.restore();
    return;
  }
  for (const from of layers) strip.drawImage(from, 0, from.height * (1 - k), from.width, from.height * k, 0, 0, width, height);
  strip.restore();
  held.delete(strip);
  if (!hold) return;
  const copy = document.createElement("canvas");
  copy.width = width;
  copy.height = height;
  copy.getContext("2d")?.drawImage(strip.canvas, 0, 0);
  held.set(strip, copy);
}
let foot = false;
/** True while that strip is being painted: its scale differs a little from the play canvas's, so what is kept as a picture is used as it is there. */
export const inActionFoot = (): boolean => foot;
export function actionFoot(
  ctx: Context,
  W: number,
  H: number,
  paint: (c: Context, end: number) => void,
) {
  const c = actionEdges.get(ctx.canvas);
  if (!c) return;
  const scale = c.canvas.width / W;
  c.save();
  c.setTransform(scale, 0, 0, scale, 0, -H * scale);
  foot = true;
  try {
    paint(c, sceneBottom(ctx, W, H));
  } finally {
    foot = false;
  }
  c.restore();
}
