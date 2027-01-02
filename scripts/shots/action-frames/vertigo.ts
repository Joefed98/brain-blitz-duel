/** Vertigo's rolling race for the frame tool (served to the browser by Vite): the 3D view over its own canvas, or the 2D painter alone. */
import type { ArcadeInputEvent } from "@/lib/arcade/engine";
import type { VgLevel } from "@/lib/arcade/vertigo";
import { drawVertigo, vgNewView, vgSetLiveView } from "@/lib/arcade/vertigo.renderer";
import { vertigoRollGameFor } from "@/lib/arcade/vertigoRoll";
import { vrFrame } from "@/lib/arcade/vertigoRollView";
import { threeView } from "@/lib/three/games/vertigo3d";

type Size = { width: number; height: number };
type Ctx = CanvasRenderingContext2D;
export function adapter(run: { seed: number; level: string; data?: { solid?: boolean; rev?: number } }) {
  const game = vertigoRollGameFor(run.level as VgLevel, run.data?.rev), view = vgNewView(), gl = document.createElement("canvas");
  let s = game.init(run.seed), shown = -1, three: Awaited<ReturnType<typeof threeView.create>> = null;
  vgSetLiveView(view);
  if (run.data?.solid) {
    (window as unknown as Record<string, unknown>)["__DUELZ_3D_FULL__"] = true;
    void threeView.create(gl, s as never, (why) => console.log("lost", why)).then((v) => { three = v; shown = -1; (window as unknown as Record<string, unknown>)["__ready"] = true; }, (e) => console.error("three", String(e)));
  }
  return {
    tick: () => s.tick,
    step: (e: ArcadeInputEvent | null) => { s = game.step(s, e); return game.isOver(s); },
    draw: (ctx: Ctx, size: Size) => {
      // The tool asks for the picture it keeps twice: only that one goes to the 3D canvas.
      if (three && shown !== s.tick && !s.ended) { shown = s.tick; vrFrame(s, view.roll, size.width / size.height); return; }
      if (!three) return drawVertigo(ctx, s as never, size, view);
      const m = ctx.getTransform();
      three.draw(s as never, size, m.a, performance.now());
      three.overlay(ctx, s as never, size);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "destination-over";
      ctx.drawImage(gl, 0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.restore();
    },
    reveal: (ctx: Ctx, size: Size) => drawVertigo(ctx, s as never, size, null),
  };
}
