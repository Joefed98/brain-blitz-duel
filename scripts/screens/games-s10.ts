/**
 * Stage 10 PR 10.9 (5 Dec 2026): a game's page as a poster. Box Six (a Logic puzzle, stars on Easy and Normal), the
 * same with Hard chosen and the page scrolled to its pips, Spacewalk (an arcade game in the Retro group), Don't Break
 * the Chain (the longest name), Gemstone with no progress yet, in dark and light, at every size and the sideways
 * tablet. The /practice?page= route as the app draws it (harness mode "practice"). Drawn by theme-check and
 * no-wrap-check after the core list (scripts/area-screens.ts finds this file).
 */
import type { Page } from "playwright";

import { ALL_SIZES, NAV_SIZES, type ThemeScreen } from "../theme-screens";
import { gamesProgressFixture } from "./games";
import type { PracticeProgressView } from "../../src/lib/practice/progress";

/** Box Six with stars on Easy and Normal (the gallery's), on top of the Games fixture. */
function posterProgress(): PracticeProgressView {
  const base = gamesProgressFixture();
  return {
    ...base,
    games: {
      ...base.games,
      sudoku: {
        easy: { best: 181, star: true, starScore: 181 },
        classic: { best: 176, star: true, starScore: 176 },
        hard: { best: 168, star: false, starScore: null },
      },
      cross: { classic: { best: 142, star: false, starScore: null } },
      chain: { easy: { best: 188, star: true, starScore: 188 } },
    },
  };
}

/** Signed in (as Compete's screens are), so the page reads the account's stars and bests. */
const ACCOUNT = {
  kind: "account", userId: "00000000-0000-4000-8000-000000000042", username: "Me_Here", colour: 4, playerNumber: 42,
  founding: true, country: "GB", createdAt: "2026-10-10T12:00:00.000Z", status: "active", isUnder18: false, deletion: null,
  rename: { kind: "free" }, email: "me@example.com",
};

const chooseHard = async (page: Page) => {
  await page.locator("[data-level-option='hard']").click();
  await page.locator("[data-level-option='hard'][aria-checked='true']").waitFor({ timeout: 10_000 });
  await page.locator("[data-game-page-levels]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
};

export default (): ThemeScreen[] => {
  // Through __harnessProfile's progress: the harness's stand-ins list getMyPracticeProgressFn twice and the Profile one
  // wins, so __harnessProgress alone never reaches the page.
  const data = { __harnessProfile: { progress: posterProgress() }, __harnessNavAccount: ACCOUNT };
  const light = { __harnessTheme: "light" };
  const page = (type: string) => ({ page: type });
  const base = { mode: "practice", plain: true, waitMs: 900 } as const;
  return [
    { ...base, name: "games s10: poster, Box Six", search: page("sudoku"), globals: data, sizes: NAV_SIZES },
    { ...base, name: "games s10 light: poster, Box Six", search: page("sudoku"), globals: { ...data, ...light }, sizes: ALL_SIZES },
    { ...base, name: "games s10: poster, Box Six on Hard, scrolled to the pips", search: page("sudoku"), globals: data, sizes: ALL_SIZES, go: chooseHard },
    { ...base, name: "games s10: poster, Spacewalk", search: page("cross"), globals: data, sizes: ALL_SIZES },
    { ...base, name: "games s10: poster, the longest name", search: page("chain"), globals: data, sizes: ALL_SIZES },
    { ...base, name: "games s10 light: poster, the longest name", search: page("chain"), globals: { ...data, ...light }, sizes: ALL_SIZES },
    { ...base, name: "games s10: poster, nothing played yet", search: page("matchup"), globals: { __harnessProfile: { progress: { games: {}, stars: 0, gems: [], noteSeen: true, freshStartAt: null } }, __harnessNavAccount: ACCOUNT }, sizes: ALL_SIZES },
  ] as ThemeScreen[];
};
