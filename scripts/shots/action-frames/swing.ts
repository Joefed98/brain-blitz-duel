/** Grappler's adapter for the frame tool (served to the browser by Vite). */
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import type { SwingState } from "@/lib/arcade/swing";
import { drawSwingArt, swingArtGameFor } from "@/lib/arcade/swing.renderer";
import { SWING_REV_RACE, SWING_V21_INTRO_SEED } from "@/lib/arcade/swingRace";

type Size = { width: number; height: number };
export function adapter(run: { seed: number; level: string }) {
  const game = swingArtGameFor(SWING_REV_RACE, run.level);
  let s: SwingState = game.init(run.seed);
  return {
    tick: () => s.tick,
    step: (e: ArcadeInputEvent | null) => {
      s = game.step(s, e);
      return game.isOver(s);
    },
    draw: (ctx: CanvasRenderingContext2D, size: Size) => drawSwingArt(ctx, s, size, true),
    reveal: (ctx: CanvasRenderingContext2D, size: Size) => drawSwingArt(ctx, s, size),
    still: (ctx: CanvasRenderingContext2D, size: Size) => {
      let q = game.init(SWING_V21_INTRO_SEED);
      while (q.tick < 90) q = game.step(q, null);
      drawSwingArt(ctx, q, size);
    },
  };
}
