/** Swerve's adapter for the frame tool (served to the browser by Vite): the race of swerveRev 7, in 2D. */
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { preloadActionArt } from "@/lib/arcade/actionArt";
import { svrClone, svrInit, svrStep, SVR_RUN_TICKS } from "@/lib/arcade/swerveRace";
import type { SvrLevel } from "@/lib/arcade/swerveRaceLevels";
import {
  drawSvrOverlay,
  drawSvrReveal,
  drawSvrWorld,
  svrNewView,
  svrSee,
} from "@/lib/arcade/swerveRace.renderer";

export function adapter(run: { seed: number; level: string }) {
  let s = svrInit(run.seed, run.level as SvrLevel, SVR_RUN_TICKS, 7);
  const view = svrNewView(false);
  return {
    ready: () => preloadActionArt("swerve"),
    tick: () => s.tick,
    step: (e: ArcadeInputEvent | null) => {
      s = svrClone(s);
      svrStep(s, e);
      return s.done > 0;
    },
    draw: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => {
      svrSee(view, s, (s.tick * 1000) / 60);
      drawSvrWorld(ctx, view, size);
      drawSvrOverlay(ctx, view, size);
    },
    reveal: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) =>
      drawSvrReveal(ctx, s, size),
    still: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => {
      const v = svrNewView(true);
      svrSee(v, svrInit(3, "normal", SVR_RUN_TICKS, 7), 0);
      drawSvrWorld(ctx, v, size);
      drawSvrOverlay(ctx, v, size);
    },
  };
}
