/**
 * Stage 10 PR 10.3 (4 Dec 2026, docs/stage10-tab-pages/README.md): the Games page's moods, Game of the week and All by
 * category, for theme-check and no-wrap-check after the core list (scripts/area-screens.ts finds this file): Shelves
 * for a player part-way through (the game of the week, Close to a star, Not tried yet, then the moods; dark), the
 * moods scrolled into view (light), and All on each side (Puzzles dark, Arcade light), at every size.
 */
import type { Page } from "playwright";

import type { PracticeProgressView } from "../../src/lib/practice/progress";
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";

/** A player part-way through: a few bests 150 to 174 without their star, a few stars, many games not tried. */
export function moodsProgressFixture(): PracticeProgressView {
  const games: PracticeProgressView["games"] = {};
  const level = (best: number, star = false) => ({ best, star, starScore: star ? best : null });
  games.sudoku = { classic: level(168) };
  games.freecell = { easy: level(182, true), classic: level(171) };
  games.pool = { classic: level(156) };
  games.wordsmith = { classic: level(162) };
  games.breaker = { easy: level(190, true), classic: level(178, true) };
  games.skyline = { classic: level(154) };
  games.unblock = { easy: level(176, true), classic: level(181, true), hard: level(177, true) };
  games.kakuro = { classic: level(131) };
  return { games, stars: 6, gems: [], noteSeen: true, freshStartAt: null };
}

const toAll = (side: "puzzles" | "arcade") => async (page: Page) => {
  await page.locator("[data-games-view-option='all']").click();
  await page.locator(`[data-games-side-option='${side}']`).click();
  await page.locator(`[data-games-side='${side}']`).waitFor({ timeout: 10_000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(300);
};

export default (): ThemeScreen[] => {
  // The progress through __harnessProfile: the harness's later getMyPracticeProgressFn (Profile's) is the one it
  // serves, so __harnessProgress alone never reaches the page (noted for Joe in PR 10.3).
  const data = { __harnessProfile: { progress: moodsProgressFixture() } };
  const light = { __harnessTheme: "light" };
  return (
    [
      { name: "games s10: shelves, the week's game and the personal shelves", mode: "practice", globals: data },
      {
        name: "games s10 light: shelves, the moods",
        mode: "practice",
        globals: { ...data, ...light },
        go: async (page: Page) => {
          await page.locator("[data-games-shelf='reflex']").scrollIntoViewIfNeeded({ timeout: 10_000 });
          await page.waitForTimeout(300);
        },
      },
      { name: "games s10: All, puzzles by category", mode: "practice", globals: data, go: toAll("puzzles") },
      { name: "games s10 light: All, arcade by group", mode: "practice", globals: { ...data, ...light }, go: toAll("arcade") },
    ] as ThemeScreen[]
  ).map((s) => ({ ...s, sizes: ALL_SIZES }));
};
