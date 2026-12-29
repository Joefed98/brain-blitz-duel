import type { Page } from "playwright";
import { readJoinBoard } from "../../../src/lib/duel/blockJoins.server";
import { BLOCK_JOIN_BANK } from "../../../src/lib/duel/blockJoinBank.server";
import type { BlockPartyPuzzleData } from "../../../src/lib/duel/types";
import { banked, dealt, onPageClock, stroke, tap } from "./_patternA";
import type { Recipe, Recipes } from "./recipe";

const BOARD = '[data-game-stage] [data-bp-frame] .bp-board';

/** The board's own tiling, piece by piece with the turn and flip buttons and a drag, all but the last `left`; `hold` picks one more up. */
export async function lay(page: Page, level: "easy" | "normal" | "expert", left: (n: number) => number, hold = false) {
  const deal = await dealt<BlockPartyPuzzleData>(page, BOARD);
  const { solution } = banked(BLOCK_JOIN_BANK[level].map(readJoinBoard), deal, ["blockers", "connectors"]);
  const n = level === "easy" ? 5 : Math.round(Math.sqrt(deal.blockers.length + solution.reduce((a, p) => a + p.cells.length, 0)));
  const many = solution.length - left(solution.length);
  const board = (await page.locator(BOARD).first().boundingBox())!;
  const cell = board.width / n;
  for (const [i, p] of solution.entries()) {
    if (i > many || (i === many && !hold)) break;
    // A tap on a loose piece turns it a quarter and, once the double tap's window has passed, puts it in the holder.
    await tap(page, `[data-game-stage] [data-bp-tray-piece="${p.piece}"]`, 1, 60);
    await page.locator(".tess-holder").waitFor();
    const turns = ((p.pose! & 3) + 3) % 4;
    if (i === many) break;
    if (p.pose! > 3) await tap(page, '[data-testid="blockparty-flip"]', 1, 120);
    if (turns) await tap(page, '[data-testid="blockparty-turn"]', turns, 120);
    await page.waitForTimeout(250);
    await page.locator('.tess-holder [data-bp-lift] > div > div').first().waitFor();
    // The held piece's own squares (its joins are drawn after them), in the order its placement lists them (both run row by row).
    const at = [...p.cells].sort((a, b) => a - b)[0]!;
    const held = await page.locator(".tess-holder [data-bp-lift] > div > div").evaluateAll((els, count) => els.slice(0, count).map((e) => e.getBoundingClientRect()).map((r) => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 })), p.cells.length);
    const first = held.reduce((a, b) => (b.y < a.y - 4 || (Math.abs(b.y - a.y) <= 4 && b.x < a.x) ? b : a));
    const to = { x: board.x + ((at % n) + 0.5) * cell, y: board.y + (Math.floor(at / n) + 0.5) * cell };
    await stroke(page, [first, { x: (first.x + to.x) / 2, y: (first.y + to.y) / 2 }, to, to], 4);
    await page.waitForTimeout(260);
  }
}

const recipe = (level: "easy" | "normal" | "expert", left: (n: number) => number, hold = false): Recipe => ({ level, play: ({ page }) => lay(page, level, left, hold) });

const end = (left: (n: number) => number): Recipe => ({
  level: "medium",
  play: async ({ page }) => {
    await onPageClock(page);
    await lay(page, "normal", left);
  },
});

export default {
  easy: recipe("easy", (n) => Math.ceil(n / 2), true),
  expert: recipe("expert", (n) => Math.ceil(n / 2), true),
  win: end(() => 0),
  "loss-clock": end(() => 1),
} satisfies Recipes;
