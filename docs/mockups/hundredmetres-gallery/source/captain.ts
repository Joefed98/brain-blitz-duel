/* Captain Joulz for the Hundred Metres mockups: the real renderer (src/lib/arcade/hero.renderer.ts), bundled into the
   page by build.py. Display only. */
import { drawHero, heroPose, heroRunPose, heroVictoryPose } from "../../../../src/lib/arcade/hero.renderer";

type Kind = "run" | "win" | "ready";
function draw(ctx: CanvasRenderingContext2D, kind: Kind, x: number, footY: number, h: number, phase = 0, lean = 0): void {
  const p = heroPose();
  if (kind === "win") heroVictoryPose(p, x, footY, h, 300, true);
  else heroRunPose(p, x, footY, h, kind === "ready" ? 0.5 : phase);
  ctx.save();
  if (lean) {
    ctx.translate(x, footY);
    ctx.rotate(lean);
    ctx.translate(-x, -footY);
  }
  drawHero(ctx, p);
  ctx.restore();
}
(globalThis as unknown as { HMCaptain: unknown }).HMCaptain = { draw };
