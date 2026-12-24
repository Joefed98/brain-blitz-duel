import type { Page } from "playwright";
import { btlBoard, btlGroups, btlLevelOf, btlSolve } from "../../../src/lib/duel/ballTrackLogic";
import { cssOnPageClock, dealt, END_LEVEL } from "./_logicA";
import type { Recipes } from "./recipe";

type Deal = { level?: string; start: number[]; colours: number[] };

/** The par changes tapped, all but the last `left`; `go` runs the marbles. */
async function set(page: Page, left: number, go = false) {
  await cssOnPageClock(page);
  const p = await dealt<Deal>(page, "balltrack");
  const board = btlBoard(btlLevelOf(p.level as never));
  const { solution } = btlSolve(board, p.start, p.colours)!;
  const changes = btlGroups(board).filter((i) => p.start[i] !== solution[i]);
  for (const i of changes.slice(0, Math.max(0, changes.length - left))) await page.locator(`[data-game-stage] [data-bt-target="${i}"]`).first().click();
  if (go) await page.locator("[data-game-stage] .bt-go").click();
}

export default {
  easy: { level: "easy", play: ({ page }) => set(page, 0) },
  expert: { level: "expert", play: ({ page }) => set(page, 1) },
  win: { level: END_LEVEL, play: ({ page }) => set(page, 0, true) },
  // One Go that misses, then nothing until the clock runs out.
  "loss-clock": {
    level: END_LEVEL,
    play: async ({ page, wait }) => {
      await set(page, 1, true);
      await wait(6000);
    },
  },
} satisfies Recipes;
