import type { Page } from "playwright";
import { serialiseLayout } from "../../../src/lib/duel/unblock";
import type { UnblockPuzzleData } from "../../../src/lib/duel/types";
import { answered, dealt, end, gridlock } from "./_patternB";
import type { Recipes } from "./recipe";

const mid = (level: "easy" | "expert") => async ({ page }: { page: Page }) => {
  const full = answered("unblock", level, await dealt<UnblockPuzzleData>(page), (a, b) => serialiseLayout(a.vehicles) === serialiseLayout(b.vehicles));
  await gridlock(page, full, Math.ceil(full.solution!.split(",").length * 0.45));
};

export default {
  easy: { level: "easy", play: mid("easy") },
  expert: { level: "expert", play: mid("expert") },
  win: end(({ page, puzzle }) => gridlock(page, puzzle as unknown as UnblockPuzzleData)),
  // One slide short: a marked car is still off its gate when the clock runs out.
  "loss-clock": end(({ page, puzzle }) => gridlock(page, puzzle as unknown as UnblockPuzzleData, 1)),
} satisfies Recipes;
