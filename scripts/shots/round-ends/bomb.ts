/** Bomb Defusal for the compare tool: the steps taken with real taps. */
import { decodeBombActions } from "../../../src/lib/duel/bomb";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

const press = async ({ page, wait }: DriverCtx, selectors: readonly string[]) => {
  for (const s of selectors) {
    await page.evaluate((q) => (document.querySelector(`[data-game-stage] ${q}`) as HTMLElement | null)?.click(), s);
    await wait(180);
  }
};
const steps = (puzzle: { sequence?: string }) =>
  decodeBombActions(puzzle.sequence ?? "").map((a) => (a[0] === "w" ? `[data-bomb-wire-row="${Number(a.slice(1)) + 1}"]` : `[data-bomb-key="${a.slice(1)}"]`));
const look = { play: (ctx: DriverCtx) => press(ctx, ['[data-bomb-wire-row="1"]', '[data-bomb-key="A"]', "[data-bomb-card]"]) };

export default {
  easy: { level: "easy", ...look },
  expert: { level: "expert", ...look },
  win: { play: (ctx) => press(ctx, [...steps(ctx.puzzle), ".bomb-go"]) },
  "loss-clock": { play: (ctx) => press(ctx, steps(ctx.puzzle).slice(0, 3)) },
} satisfies Recipes;
