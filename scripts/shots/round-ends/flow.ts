import type { Page } from "playwright";
import { FLOW_EASY_BANK } from "../../../src/lib/duel/flowEasyBank.server";
import { flowGrid } from "../../../src/lib/duel/flow";
import { FLOW_LANE_BANK } from "../../../src/lib/duel/flowLaneBank.server";
import { readLaneBoard } from "../../../src/lib/duel/flowLevels.server";
import type { FlowPuzzleData } from "../../../src/lib/duel/types";
import { banked, dealt, onPageClock, stroke } from "./_patternA";
import type { Recipes } from "./recipe";

const BOARD = "[data-game-stage] [data-chroma-board]";

/** The board's own lines, a stroke each, all but the last `left`; `part` draws one more half way and stops. */
export async function draw(page: Page, level: "easy" | "expert", left: (n: number) => number, part = false) {
  const deal = await dealt<FlowPuzzleData>(page, BOARD);
  const boards: Partial<FlowPuzzleData>[] = level === "easy" ? FLOW_EASY_BANK : FLOW_LANE_BANK[level].map(readLaneBoard);
  const { solution } = banked(boards, deal, ["pairs", "walls"]);
  const { cols, rows } = flowGrid(deal);
  const box = (await page.locator(BOARD).boundingBox())!;
  const at = (c: number) => ({ x: box.x + ((c % cols) + 0.5) * (box.width / cols), y: box.y + (Math.floor(c / cols) + 0.5) * (box.height / rows) });
  const full = solution!.length - left(solution!.length);
  for (const [i, line] of solution!.entries()) {
    if (i > full || (i === full && !part)) break;
    await stroke(page, (i < full ? line : line.slice(0, Math.ceil(line.length / 2))).map(at), 3);
    await page.waitForTimeout(120);
  }
  await page.waitForTimeout(400);
  // A resting mouse would light whatever is under it.
  await page.mouse.move(2, 2);
}

export default {
  easy: { level: "easy", play: ({ page }) => draw(page, "easy", (n) => Math.ceil(n / 2), true) },
  expert: { level: "expert", play: ({ page }) => draw(page, "expert", (n) => Math.ceil(n / 2), true) },
  win: { level: "easy", play: async ({ page }) => (await onPageClock(page), draw(page, "easy", () => 0)) },
  "loss-clock": { level: "easy", play: async ({ page }) => (await onPageClock(page), draw(page, "easy", () => 1)) },
} satisfies Recipes;
