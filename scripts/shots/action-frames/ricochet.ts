/** Moon Climb's adapter for the frame tool (served to the browser by Vite). */
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { MOON_REV_HERO } from "@/lib/arcade/moonRace";
import { drawNinjaFrame, moonArtGameFor } from "@/lib/arcade/ricochetNinja.renderer";
import { moonRaceIntroState } from "@/lib/arcade/moonRaceStill";

type Size = { width: number; height: number };
export function adapter(run: { seed: number; level: string }) {
  const game = moonArtGameFor(MOON_REV_HERO, run.level);
  let s = game.init(run.seed);
  return {
    tick: () => s.tick,
    step: (e: ArcadeInputEvent | null) => {
      s = game.step(s, e);
      return game.isOver(s);
    },
    draw: (ctx: CanvasRenderingContext2D, size: Size) => drawNinjaFrame(ctx, s, size, true),
    reveal: (ctx: CanvasRenderingContext2D, size: Size) => drawNinjaFrame(ctx, s, size),
    still: (ctx: CanvasRenderingContext2D, size: Size) => drawNinjaFrame(ctx, moonRaceIntroState(), size),
  };
}
