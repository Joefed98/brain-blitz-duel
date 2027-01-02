/** Grappler's adapter for the frame tool (served to the browser by Vite): the race through the forest (swingRev 24). */
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import { grClone, grInit, grStep } from "@/lib/arcade/grapplerRace";
import { grLevelOf } from "@/lib/arcade/grapplerLevels";
import { drawGrapplerRace } from "@/lib/arcade/grapplerRaceEnd.renderer";
import { grIntroState } from "@/lib/arcade/grapplerRaceIntro";

type Size = { width: number; height: number };
export function adapter(run: { seed: number; level: string; data?: Record<string, unknown> }) {
  let s = grInit(run.seed, grLevelOf(run.level), Number(run.data?.["best"] ?? 0) || undefined);
  return {
    tick: () => s.tick,
    step: (e: ArcadeInputEvent | null) => {
      s = grClone(s);
      grStep(s, e);
      return s.done > 0;
    },
    draw: (ctx: CanvasRenderingContext2D, size: Size) => drawGrapplerRace(ctx, s, size, false),
    reveal: (ctx: CanvasRenderingContext2D, size: Size) => drawGrapplerRace(ctx, s, size, 5),
    still: (ctx: CanvasRenderingContext2D, size: Size) => drawGrapplerRace(ctx, grIntroState(), size, false),
  };
}
