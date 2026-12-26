/**
 * Practice with no clock (25 Dec 2026, Joe's signed sheets; docs/build-dec-2026/no-clock/README.md) for theme-check and
 * no-wrap-check: the round in play, Show answer asked, the answer on the board, the end, and a deal that didn't come. The
 * page's two buttons are on game-poster.ts's screens. Box Six, on the harness's own stand-in for the server.
 */
import type { Page } from "playwright";

import { withSeededRandom } from "../../src/lib/duel/random";
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { noClockResult, withNoClockLimit } from "../../src/lib/duel/noClock.server";
import { splitPuzzle } from "../../src/lib/duel/secrets";
import type { PuzzleData } from "../../src/lib/duel/types";
import { noClockSolve } from "../no-clock-solves";
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";

const press = async (page: Page) => {
  await page.locator("[data-game-page-no-clock='sudoku']").click();
  await page.locator("[data-no-clock-show]").waitFor({ timeout: 20_000 });
  await page.locator("[data-no-clock-lights]").waitFor({ state: "detached", timeout: 10_000 });
};
const ask = async (page: Page) => {
  await press(page);
  await page.locator("[data-no-clock-show]").click();
  await page.locator("[data-no-clock-foot]").waitFor({ timeout: 5_000 });
};
const answer = async (page: Page) => {
  await ask(page);
  await page.locator("[data-no-clock-show-it]").click();
  await page.locator("[data-no-clock-answer-foot]").waitFor({ timeout: 10_000 });
};
/** Solved as a player would: the last square filled in by taps on the harness's own board. */
const solve = (solution: number[]) => async (page: Page) => {
  await press(page);
  const cells = page.locator("[data-killer] [data-killer-cell]");
  for (let i = 0; i < solution.length; i++) {
    if ((await cells.nth(i).getAttribute("data-tone")) === "given") continue;
    await cells.nth(i).click();
    await page.locator(`.killer-key:nth-child(${solution[i]})`).click();
  }
  await page.locator("[data-no-clock-end]").waitFor({ timeout: 20_000 });
};
const missing = async (page: Page) => {
  await page.locator("[data-game-page-no-clock='sudoku']").click();
  await page.locator("[data-no-clock-retry]").waitFor({ timeout: 10_000 });
};

export default (): ThemeScreen[] => {
  const full = withSeededRandom(41, () => generatePuzzle("sudoku", { bankSeed: 41 })) as PuzzleData & { solution: number[] };
  const puzzle = withNoClockLimit(splitPuzzle(full).pub as PuzzleData);
  const deal = (end: unknown) => ({ __harnessNoClock: { puzzle, end } });
  const shown = noClockResult(full, "", 465_000);
  const solved = noClockResult(full, noClockSolve(full), 3_905_000);
  const light = { __harnessTheme: "light" };
  const base = { mode: "practice", plain: true, search: { page: "sudoku" }, sizes: ALL_SIZES, waitMs: 600 } as const;
  return [
    { ...base, name: "no clock: Box Six in play", globals: deal(shown), go: press },
    { ...base, name: "no clock: Show answer asked", globals: deal(shown), go: ask },
    { ...base, name: "no clock: the answer, in grey", globals: deal(shown), go: answer },
    { ...base, name: "no clock: solved, over an hour", globals: deal(solved), go: solve(full.solution) },
    { ...base, name: "no clock light: solved, over an hour", globals: { ...deal(solved), ...light }, go: solve(full.solution) },
    { ...base, name: "no clock: the deal didn't come", globals: {}, go: missing },
  ];
};
