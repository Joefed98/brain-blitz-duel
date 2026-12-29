/** High Rise's adapter for the frame tool (served to the browser by Vite). */
import { preloadActionArt } from "@/lib/arcade/actionArt";
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { SKYLINE_REV_PAIRS, skylineAimOf, skylineGameFor } from "@/lib/arcade/skyline";
import { drawSkylineArt, drawSkylineRunPicture } from "@/lib/arcade/skyline.renderer";

export function adapter(run: { seed: number; level: string }) {
  const game = skylineGameFor(SKYLINE_REV_PAIRS, run.level === "normal" ? null : run.level);
  let s = game.init(run.seed);
  return {
    ready: () => preloadActionArt("skyline"),
    tick: () => s.tick,
    step: (e: ArcadeInputEvent | null) => {
      s = game.step(s, Boolean(e));
      return game.isOver(s);
    },
    draw: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => drawSkylineArt(ctx, s, size),
    reveal: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) =>
      drawSkylineRunPicture(ctx, { floors: s.blocks.map((b, i) => ({ ...b, kind: i === 0 ? ("base" as const) : i % 3 ? ("perfect" as const) : ("trim" as const) })), losses: [], paired: true, steel: s.pairs!.steel } as never, size),
    still: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => {
      let q = game.init(1);
      while (q.tick < 330) q = game.step(q, Math.abs(q.x - skylineAimOf(q)) <= 400);
      drawSkylineArt(ctx, q, size);
    },
  };
}
