/**
 * The dusk behind a Strategy game's performance box. All five signed pictures lower the whole play area by the same 27 % as
 * the box comes up; the shared host draws no scrim, so each game lays this over its own canvas, last of all.
 */
import { roundEndNow, type RoundEndMoment } from "@/lib/roundEnd/moment";

const DIM_MS = 260;
const DIM = 0.27;

/** How far the dusk has fallen, 0 to 1 (1 at once under reduced motion). */
export function boxDim(moment: RoundEndMoment | null, now: number): number {
  if (moment?.phase !== "box") return 0;
  return moment.still ? 1 : Math.min(1, Math.max(0, (now - moment.startedAt) / DIM_MS));
}

/** The dusk's fill once it has fallen `dim` of the way. */
export const boxDimFill = (dim: number): string => `rgba(8,6,28,${DIM * dim})`;

/** Over the whole canvas, whatever transform is on it. `drawn`: only what the canvas holds (another layer behind it dims itself). */
export function drawBoxDim(ctx: CanvasRenderingContext2D, type: string, now: number, drawn = false): void {
  const dim = boxDim(roundEndNow(type), now);
  if (dim <= 0) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = drawn ? "source-atop" : "source-over";
  ctx.fillStyle = boxDimFill(dim);
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}
