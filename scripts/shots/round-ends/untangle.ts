import type { Page } from "playwright";
import type { UntanglePuzzleData } from "../../../src/lib/duel/untangle";
import { carry, dealt, ease, end } from "./_patternB";
import type { Recipes } from "./recipe";

/** The proved drags in their order, `left` short of the end. */
async function home(page: Page, full: UntanglePuzzleData, left: number): Promise<void> {
  const dots = full.dots.map((d) => [...d]);
  for (const k of full.order!.slice(0, full.order!.length - left)) {
    await carry(page, dots, k, full.home![k]!);
    dots[k] = full.home![k]!;
  }
}

export default {
  easy: { level: "easy", play: async ({ page }) => ease(page, await dealt(page), 1) },
  expert: { level: "expert", play: async ({ page }) => ease(page, await dealt(page), 2) },
  win: end(({ page, puzzle }) => home(page, puzzle as unknown as UntanglePuzzleData, 0)),
  "loss-clock": end(({ page, puzzle }) => home(page, puzzle as unknown as UntanglePuzzleData, 1)),
} satisfies Recipes;
