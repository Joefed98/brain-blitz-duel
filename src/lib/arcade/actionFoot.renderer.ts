/** The scenery that runs on under an Action game's play canvas, down to the screen's edge (`ActionEdge`). Display only. */
type Context = CanvasRenderingContext2D;

// A separate scenery-only canvas below the interactive stage. Its height
// comes from the actual clearance, including any extra safe-area space.
export const actionEdges = new WeakMap<HTMLCanvasElement, Context>();
export function sceneBottom(ctx: Context, W: number, H: number) {
  const layer = actionEdges.get(ctx.canvas)?.canvas;
  return layer ? H + (W * layer.height) / layer.width : H;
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
