/** High Rise's thrown floor (skylineRev 16): its adapter for the frame tool (served to the browser by Vite). */
import { preloadActionArt } from "@/lib/arcade/actionArt";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { skylineGameFor } from "@/lib/arcade/skyline";
import { drawSkylineArt } from "@/lib/arcade/skyline.renderer";
import { SKYLINE_REV_THROW } from "@/lib/arcade/skylineThrow";

export function adapter(run: { seed: number; level: string }) {
  const game = skylineGameFor(SKYLINE_REV_THROW, run.level === "normal" ? null : run.level);
  let s = game.init(run.seed);
  return {
    ready: () => preloadActionArt("skyline"),
    tick: () => s.tick,
    step: (e: ArcadeInputEvent | null) => {
      s = game.step(s, Boolean(e));
      return game.isOver(s);
    },
    draw: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => drawSkylineArt(ctx, s, size),
  };
}
