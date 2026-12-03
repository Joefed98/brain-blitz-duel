/**
 * Stage 7, PR 1 (1 Dec 2026; docs/leaderboards.md "Opening on you"): the rating board opened on you, for theme-check and
 * no-wrap-check. Global (16-character names, five-digit places, a shared place, hidden players, your gap line), a
 * player's card opened from a slim row, a small friends board, a friends board of just you, "Top of the board" and a
 * guest (no row of their own: the top). Each drawn dark and light at every size (VIEWPORTS plus ALL_SIZES). The
 * stand-in answers are scripts/leaderboards-fixture.ts's, served by scripts/safe-area-harness.tsx (aroundBoardFn,
 * window.__harnessBoardsScope). Found by scripts/area-screens.ts.
 */
import type { Page } from "playwright";

import { aroundFixture, boardsFixture } from "../leaderboards-fixture";
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";

const openFirstCard = async (page: Page) => {
  await page.locator("[data-board-around] [data-open-card]").first().click();
  await page.locator("[data-card-sheet] [data-player-card]").waitFor({ timeout: 10_000 });
  await page.waitForTimeout(500);
};
const openTop = async (page: Page) => {
  await page.locator('[data-board-view="top"]').click();
  await page.locator("[data-board-podium]").waitFor({ timeout: 10_000 });
  await page.waitForTimeout(400);
};

const boards = (around: ReturnType<typeof aroundFixture> | undefined) => ({ ...boardsFixture(), ...(around ? { around } : {}) });

const DARK: ThemeScreen[] = [
  { name: "leaderboards s7: opened on you, global", mode: "leaderboards", plain: true, globals: { __harnessBoards: boards(aroundFixture()), __harnessBoardsScope: "global" }, waitMs: 1000 },
  { name: "leaderboards s7: a card from a slim row", mode: "leaderboards", plain: true, globals: { __harnessBoards: boards(aroundFixture()), __harnessBoardsScope: "global" }, waitMs: 800, go: openFirstCard },
  { name: "leaderboards s7: friends, three of you", mode: "leaderboards", plain: true, globals: { __harnessBoards: boards(aroundFixture({ friends: 3 })) }, waitMs: 1000 },
  { name: "leaderboards s7: friends, just you", mode: "leaderboards", plain: true, globals: { __harnessBoards: boards(aroundFixture({ friends: 1 })) }, waitMs: 1000 },
  { name: "leaderboards s7: top of the board", mode: "leaderboards", plain: true, globals: { __harnessBoards: boards(aroundFixture()), __harnessBoardsScope: "global" }, waitMs: 800, go: openTop },
  { name: "leaderboards s7: a guest", mode: "leaderboards", plain: true, globals: { __harnessBoards: boards(undefined), __harnessBoardsGuest: true }, waitMs: 1000 },
];

/** Every screen above, dark then light, at every size. */
export default (): ThemeScreen[] => [
  ...DARK.map((s) => ({ ...s, sizes: ALL_SIZES })),
  ...DARK.map((s) => ({ ...s, name: `${s.name}, light`, globals: { ...(s.globals ?? {}), __harnessTheme: "light" }, sizes: ALL_SIZES })),
];
