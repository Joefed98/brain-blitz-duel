/** Labyrinth for the compare tool: real drags along the fastest route, gates waited out, in real time (the server times the run by its own clock). */
import { mazeFastest } from "../../../src/lib/duel/attentionPlay/labyrinth";
import type { MazePuzzleData } from "../../../src/lib/duel/types";
import type { DriverCtx } from "../driver";
import type { Recipes } from "./recipe";

const walk = (leave: number) => async ({ page, puzzle, wait }: DriverCtx) => {
  const d = puzzle as MazePuzzleData;
  const all = mazeFastest(d, 125)!.route;
  const route = all.slice(0, all.length - leave);
  const cols = d.cols ?? 19;
  await page.evaluate(([cells, n, rows]) => {
    const board = document.querySelector("[data-game-stage] [data-maze-garden]")!;
    const r = board.querySelector("[data-maze-board]")!.getBoundingClientRect();
    cells.forEach((c, i) => {
      const at = { clientX: r.left + (((c % n) + 0.5) * r.width) / n, clientY: r.top + ((Math.floor(c / n) + 0.5) * r.height) / rows };
      board.dispatchEvent(new PointerEvent(i ? "pointermove" : "pointerdown", { bubbles: true, cancelable: true, buttons: 1, pointerId: 1, ...at }));
    });
  }, [route, cols, d.cells.length / cols] as const);
  const goal = String(route.at(-1));
  for (let i = 0; i < 400; i++) {
    await wait(100);
    if ((await page.getAttribute("[data-game-stage] [data-maze-garden]", "data-maze-head")) === goal) return;
  }
};

export default { win: { play: walk(0) }, "loss-clock": { play: walk(5) } } satisfies Recipes;
