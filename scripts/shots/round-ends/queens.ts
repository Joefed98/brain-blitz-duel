import type { Page } from "playwright";
import type { QueensPuzzleData } from "../../../src/lib/duel/queens";
import { queensSolutions } from "../../../src/lib/duel/queens.server";
import { dealt, ending, tap } from "./_logicB";
import type { Recipes } from "./recipe";

const CELL = (cell: number) => `[data-queens-board] [data-cell="${cell}"]`;

/** Crosses on some empty squares of the first rows (one tap), then crowns on the solution's (two taps), all but `left`. */
async function crown(page: Page, left: (n: number) => number, crosses = 0) {
  const p = await dealt<QueensPuzzleData>(page, "[data-lb='queens']");
  const solved = queensSolutions(p.size, p.perLine, p.regions, 1)[0]!;
  const empty = Array.from({ length: p.size * 3 }, (_, cell) => cell).filter((cell) => !solved.includes(cell));
  for (const cell of empty.slice(2, 2 + crosses)) await tap(page, CELL(cell));
  for (const cell of solved.slice(0, solved.length - left(solved.length))) await tap(page, CELL(cell), 2);
}

export default {
  easy: { level: "easy", play: ({ page }) => crown(page, (n) => n - 2, 7) },
  expert: { level: "expert", play: ({ page }) => crown(page, (n) => Math.ceil(n / 2), 16) },
  win: { level: "easy", play: ending((page) => crown(page, () => 0)) },
  "loss-clock": { level: "easy", play: ending((page) => crown(page, () => 1)) },
} satisfies Recipes;
