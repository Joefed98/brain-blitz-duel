/**
 * Stage 7, PR 2 (3 Dec 2026; docs/leaderboards.md "The Daily board, opened on you"): the Daily board opened on you,
 * for theme-check and no-wrap-check. Opened on you with yesterday's winner (16-character names, four-digit places, a
 * shared place, hidden players, your gap and share, the headed Time column), a player's card from a slim row, a shared
 * 1st yesterday (three names, and the sheet a tap opens with all three cards), a hidden winner, the top 100 and friends under the same column heading, and a guest.
 * Each drawn dark and light at every size. The stand-in answers are scripts/leaderboards-fixture.ts's, served by
 * scripts/safe-area-harness.tsx (dailyAroundBoardFn). Found by scripts/area-screens.ts.
 */
import type { Page } from "playwright";

import { boardsFixture, dailyAroundFixture, yesterdayFixture } from "../leaderboards-fixture";
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";

const openFirstCard = async (page: Page) => {
  await page.locator("[data-board-around] [data-open-card]").first().click();
  await page.locator("[data-card-sheet] [data-player-card]").waitFor({ timeout: 10_000 });
  await page.waitForTimeout(500);
};
const openWinners = async (page: Page) => {
  await page.locator("[data-daily-yesterday] [data-open-card]").click();
  await page.locator("[data-winners-sheet] [data-winner]").first().waitFor({ timeout: 10_000 });
  await page.waitForTimeout(500);
};
const pick = (view: "top100" | "friends") => async (page: Page) => {
  await page.locator(`[data-scope="${view}"]`).click();
  await page.locator(`[data-daily-view="${view}"] [data-board-list]`).waitFor({ timeout: 10_000 });
  await page.waitForTimeout(400);
};

const withYesterday = (y = yesterdayFixture()) => {
  const b = boardsFixture();
  return { ...b, daily: { ...b.daily, yesterday: y }, dailyAround: dailyAroundFixture({ yesterday: y }) };
};

const DARK: ThemeScreen[] = [
  { name: "daily s7: opened on you", mode: "dailyboard", plain: true, globals: { __harnessBoards: withYesterday() }, waitMs: 1200 },
  { name: "daily s7: a card from a slim row", mode: "dailyboard", plain: true, globals: { __harnessBoards: withYesterday() }, waitMs: 1000, go: openFirstCard },
  { name: "daily s7: joint winners yesterday", mode: "dailyboard", plain: true, globals: { __harnessBoards: withYesterday(yesterdayFixture({ winners: 3 })) }, waitMs: 1200 },
  { name: "daily s7: a hidden winner", mode: "dailyboard", plain: true, globals: { __harnessBoards: withYesterday(yesterdayFixture({ hidden: true })) }, waitMs: 1200 },
  { name: "daily s7: the top 100", mode: "dailyboard", plain: true, globals: { __harnessBoards: withYesterday() }, waitMs: 1000, go: pick("top100") },
  { name: "daily s7: friends", mode: "dailyboard", plain: true, globals: { __harnessBoards: withYesterday() }, waitMs: 1000, go: pick("friends") },
  // 4 Dec 2026 (Joe): a tap on joint winners opens every winner's card in one sheet.
  { name: "daily s7: joint winners' cards", mode: "dailyboard", plain: true, globals: { __harnessBoards: withYesterday(yesterdayFixture({ winners: 3 })) }, waitMs: 1000, go: openWinners },
];

/** Every screen above, dark then light, at every size. */
export default (): ThemeScreen[] => [
  ...DARK.map((s) => ({ ...s, sizes: ALL_SIZES })),
  ...DARK.map((s) => ({ ...s, name: `${s.name}, light`, globals: { ...(s.globals ?? {}), __harnessTheme: "light" }, sizes: ALL_SIZES })),
];
