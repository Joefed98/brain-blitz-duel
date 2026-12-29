import type { Page } from "playwright";
import { FLOOD_FRONT_STEP } from "../../../src/lib/duel/agreed/floodFronts";
import { solveFloodFronts } from "../../../src/lib/duel/agreed/floodFrontsSolve.server";
import type { FloodPuzzleData } from "../../../src/lib/duel/types";
import { cssOnPageClock, dealt, END_LEVEL } from "./_logicA";
import type { Recipes } from "./recipe";

const press = (page: Page, move: number) =>
  page.locator(`[data-game-stage] [data-front="${Math.floor(move / FLOOD_FRONT_STEP)}"] [data-pot="${move % FLOOD_FRONT_STEP}"]`).click();

/** The par route, all but its last `left` moves. */
async function pour(page: Page, left: (n: number) => number) {
  await cssOnPageClock(page);
  const p = await dealt<FloodPuzzleData>(page, "flood");
  const solved = solveFloodFronts(p.grid, p.cols!, p.colours!, p.fronts!, p.par, 2_000_000);
  if (solved.kind !== "solved") throw new Error("no route");
  for (const move of solved.route.slice(0, solved.route.length - left(solved.route.length))) await press(page, move);
}

/** Every move spent going back and forth between two colours. */
async function waste(page: Page) {
  await cssOnPageClock(page);
  const p = await dealt<FloodPuzzleData>(page, "flood");
  const held = [p.grid[0], p.grid[p.grid.length - 1]];
  const [a, b] = Array.from({ length: p.colours! }, (_, c) => c).filter((c) => !held.includes(c));
  for (let i = 0; i < p.moveLimit!; i++) await press(page, i % 2 ? b! : a!);
}

export default {
  easy: { level: "easy", play: ({ page }) => pour(page, (n) => Math.ceil(n * 0.6)) },
  expert: { level: "expert", play: ({ page }) => pour(page, (n) => Math.ceil(n * 0.55)) },
  win: { level: END_LEVEL, play: ({ page }) => pour(page, () => 0) },
  "loss-moves": { level: END_LEVEL, play: ({ page }) => waste(page) },
  "loss-clock": { level: END_LEVEL, play: ({ page }) => pour(page, () => 3) },
} satisfies Recipes;
