/** Swerve's adapter for the frame tool (served to the browser by Vite). */
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { drawSwerve2, drawSwerveReveal, svNewView } from "@/lib/arcade/swerve2.renderer";
import { preloadActionArt } from "@/lib/arcade/actionArt";
import { svInit, svStep, SWERVE_REV_LANCE, type SvLevel } from "@/lib/arcade/swerve2";

export function adapter(run: { seed: number; level: string }) {
  let s = svInit(run.seed, run.level as SvLevel, SWERVE_REV_LANCE);
  const view = svNewView(run.level as SvLevel, SWERVE_REV_LANCE);
  view.live = true;
  return {
    ready: () => preloadActionArt("swerve"),
    tick: () => s.tick,
    step: (e: ArcadeInputEvent | null) => {
      s = svStep(s, e);
      return s.ended > 0;
    },
    draw: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => drawSwerve2(ctx, s, size, view),
    reveal: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => drawSwerveReveal(ctx, s, size),
    still: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => drawSwerve2(ctx, { ...svInit(3, "normal", SWERVE_REV_LANCE), tick: 150, acted: 1 }, size, svNewView("normal", SWERVE_REV_LANCE)),
  };
}
