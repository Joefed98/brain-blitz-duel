/** Night Shift's adapter for the frame tool (served to the browser by Vite). */
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { nightshiftGameFor, nsOracleTap, SHIFT_REV_HEIST } from "@/lib/arcade/nightshift";
import { drawNightshift, nsNewView } from "@/lib/arcade/nightshift.renderer";
import type { Level } from "@/lib/levels/levels";

export function adapter(run: { seed: number; level: string }) {
  const game = nightshiftGameFor(run.level as Level, SHIFT_REV_HEIST);
  let s = game.init(run.seed);
  const view = nsNewView();
  return {
    tick: () => s.tick,
    step: (e: ArcadeInputEvent | null) => {
      s = game.step(s, e);
      return game.isOver(s);
    },
    draw: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => drawNightshift(ctx, s, size, view),
    reveal: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => drawNightshift(ctx, s, size),
    still: (ctx: CanvasRenderingContext2D, size: { width: number; height: number }) => {
      let q = nightshiftGameFor("normal", SHIFT_REV_HEIST).init(11);
      while (q.tick < 120) q = game.step(q, nsOracleTap(q));
      drawNightshift(ctx, q, size);
    },
  };
}
