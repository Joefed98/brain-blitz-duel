/**
 * Stage 7, PR 4 (4 Dec 2026; docs/leaderboards.md "Category boards"): a category board in its own colour, headed by its
 * #1 player's card, for theme-check and no-wrap-check: Logic opened on you, a hidden #1 (no card), Sports' top view
 * (the colour band and title only, the podium below) and a card opened from the head. Each drawn dark and light at every
 * size. The stand-in answers are scripts/leaderboards-fixture.ts's (aroundFixture), served by
 * scripts/safe-area-harness.tsx. Found by scripts/area-screens.ts.
 */
import type { Page } from "playwright";

import { aroundFixture, boardsFixture } from "../leaderboards-fixture";
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";

/** Picks a board from the computer's side list where it shows, else from the phone's picker sheet. */
const pickBoard = (board: string) => async (page: Page) => {
  const side = page.locator(`[data-board-side] [data-board="${board}"]`);
  if (await side.isVisible().catch(() => false)) await side.click();
  else {
    await page.locator("[data-board-picker]").click();
    await page.locator(`[data-board-option="${board}"]`).click();
  }
  await page.locator(`[data-category-lead="${board}"]`).waitFor({ timeout: 10_000 });
  await page.waitForTimeout(600);
};
const then = (first: (page: Page) => Promise<void>, next: (page: Page) => Promise<void>) => async (page: Page) => {
  await first(page);
  await next(page);
};
const openTop = async (page: Page) => {
  await page.locator('[data-board-view="top"]').click();
  await page.locator("[data-board-podium]").waitFor({ timeout: 10_000 });
  await page.waitForTimeout(400);
};
const openLeadCard = async (page: Page) => {
  await page.locator("[data-category-first] [data-open-card]").click();
  await page.locator("[data-card-sheet] [data-player-card]").waitFor({ timeout: 10_000 });
  await page.waitForTimeout(500);
};

/** The opened-on-you answer with a hidden player at 1st. */
function hiddenFirst() {
  const a = aroundFixture();
  const hidden = a.top.find((r) => r.hidden)!;
  return { ...a, top: [{ ...hidden, rank: 1 }, ...a.top.slice(1)] };
}

const boards = (around: ReturnType<typeof aroundFixture>) => ({ ...boardsFixture(), around });
const base = { mode: "leaderboards" as const, plain: true };

const DARK: ThemeScreen[] = [
  { name: "leaderboards s7: category board, Logic", ...base, globals: { __harnessBoards: boards(aroundFixture()), __harnessBoardsScope: "global" }, waitMs: 800, go: pickBoard("logic") },
  { name: "leaderboards s7: category board, a hidden #1", ...base, globals: { __harnessBoards: boards(hiddenFirst()), __harnessBoardsScope: "global" }, waitMs: 800, go: pickBoard("logic") },
  { name: "leaderboards s7: category board, top view", ...base, globals: { __harnessBoards: boards(aroundFixture()), __harnessBoardsScope: "global" }, waitMs: 800, go: then(pickBoard("sports"), openTop) },
  { name: "leaderboards s7: category board, #1's card", ...base, globals: { __harnessBoards: boards(aroundFixture()), __harnessBoardsScope: "global" }, waitMs: 800, go: then(pickBoard("retro"), openLeadCard) },
];

/** Every screen above, dark then light, at every size. */
export default (): ThemeScreen[] => [
  ...DARK.map((s) => ({ ...s, sizes: ALL_SIZES })),
  ...DARK.map((s) => ({ ...s, name: `${s.name}, light`, globals: { ...(s.globals ?? {}), __harnessTheme: "light" }, sizes: ALL_SIZES })),
];
