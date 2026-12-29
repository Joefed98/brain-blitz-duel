/** Double Take for the compare tool: real taps on the pictures. */
import { paintDiff, type PaintedPicture } from "../../../src/lib/duel/doubleTakePainted";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

/** Taps world points of a panel (0 above, 1 below). */
const tap = async ({ page, wait }: DriverCtx, panel: number, points: readonly { x: number; y: number }[]) => {
  for (const { x, y } of points) {
    await page.evaluate(([p, wx, wy]) => {
      const el = document.querySelectorAll<HTMLElement>("[data-game-stage] [data-dt-paint-panel]")[p!]!;
      const r = el.getBoundingClientRect();
      const s = r.width / 400;
      const y0 = Math.max(-90, Math.min(340 - r.height / s, 130 - r.height / s / 2));
      el.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, clientX: r.left + wx! * s, clientY: r.top + (wy! - y0) * s }));
    }, [panel, x, y] as const);
    await wait(120);
  }
};
const places = (puzzle: { painted: PaintedPicture[] }, i: number) => puzzle.painted[i]!.changes.map((id) => paintDiff(puzzle.painted[i]!.scene, id)!);
const both = (leave: number) => async (ctx: DriverCtx) => {
  await ctx.wait(700);
  await tap(ctx, 0, places(ctx.puzzle, 0));
  await ctx.wait(600);
  const second = places(ctx.puzzle, 1);
  await tap(ctx, 1, second.slice(0, second.length - leave));
};
const wander = { play: async (ctx: DriverCtx) => ctx.wait(700).then(() => tap(ctx, 0, [{ x: 150, y: 200 }])) };

export default {
  easy: { level: "easy", ...wander },
  expert: { level: "expert", ...wander },
  win: { play: both(0) },
  "loss-clock": { play: both(1) },
  "loss-misses": {
    play: async (ctx) => {
      await ctx.wait(700);
      await tap(ctx, 0, places(ctx.puzzle, 0));
      await ctx.wait(600);
      // Six wrong taps on the second picture (Normal allows five), then everything found.
      const second = places(ctx.puzzle, 1);
      const clear = Array.from({ length: 13 * 20 }, (_, i) => ({ x: 10 + (i % 20) * 20, y: 10 + Math.floor(i / 20) * 20 })).filter((p) => !second.some((d) => Math.hypot(d.x - p.x, d.y - p.y) < 52));
      await tap(ctx, 1, clear.slice(0, 6));
      await tap(ctx, 1, second);
    },
  },
} satisfies Recipes;
