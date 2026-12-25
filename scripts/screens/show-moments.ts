/**
 * Stage 8's show moments for theme-check and no-wrap-check. PR 11: the Daily's results: the Daily Puzzle's six rows (one
 * missed; its card since 25 Dec 2026), the Daily Arcade's three tiles in one row, and a row opened on its breakdown,
 * dark and light at every size. Found by scripts/area-screens.ts.
 */
import type { Page } from "playwright";

import { ALL_SIZES, type ThemeScreen } from "../theme-screens";
import { showMomentsDaily } from "./show-moments-fixture";

const light = { __harnessTheme: "light" };

/** Opens the results and waits for the grid to settle (the last tile's bar charges by about 1.6 s). */
const openResults = async (page: Page) => {
  await page.locator("[data-daily-results]").click();
  await page.locator("[data-daily-grid]").waitFor({ timeout: 20_000 });
  await page.waitForTimeout(1_800);
};

const openTile = async (page: Page) => {
  await openResults(page);
  await page.locator("[data-daily-tile] button").nth(1).click();
  await page.locator("[data-daily-detail]").waitFor({ timeout: 10_000 });
  await page.waitForTimeout(600);
};

export default (): ThemeScreen[] => {
  const screens: ThemeScreen[] = [];
  for (const [theme, globals] of [["dark", {}], ["light", light]] as const) {
    screens.push(
      { name: `show moments ${theme}: daily puzzle grid`, mode: "daily", daily: () => showMomentsDaily().puzzle, globals, sizes: ALL_SIZES, go: openResults },
      { name: `show moments ${theme}: daily arcade grid`, mode: "daily", daily: () => showMomentsDaily().arcade, search: { kind: "arcade" }, globals, sizes: ALL_SIZES, go: openResults },
      { name: `show moments ${theme}: daily grid, a tile open`, mode: "daily", daily: () => showMomentsDaily().puzzle, globals, sizes: ALL_SIZES, go: openTile },
    );
  }
  return screens;
};
