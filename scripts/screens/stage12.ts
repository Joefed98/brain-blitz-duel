/**
 * Stage 12, PR 1 (the game motifs and the identity slot) for theme-check and no-wrap-check: the pages that now carry a
 * game's motif, in the light theme (the motifs' deeper inks, --jz-motif-<family>) at every size: Home's featured game,
 * a game's page, the round results and standings (the round's game), the Daily strip (its rounds' list) and the answer
 * reveal's header. The dark theme's versions are already in the core list (their screens are unchanged but for the
 * motif). Found by scripts/area-screens.ts.
 */
import type { Page } from "playwright";

import { dailyFixture } from "../daily-fixture";
import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

const light = { __harnessTheme: "light" };

export default (): ThemeScreen[] => [
  { name: "stage 12 light: home, the featured game", mode: "home", globals: light, sizes: ALL_SIZES },
  { name: "stage 12 light: game page, Box Six", mode: "practice", plain: true, search: { page: "sudoku" }, globals: light, sizes: ALL_SIZES, waitMs: 900 },
  { name: "stage 12 light: round leaderboard, 2 players", mode: "room", room: room("in_progress", "result", { rounds: 2 }), globals: light, sizes: ALL_SIZES, waitMs: 2500 },
  { name: "stage 12 light: round leaderboard, 10 players", mode: "room", room: room("in_progress", "result", { players: 10, rounds: 2 }), globals: light, sizes: ALL_SIZES, waitMs: 2500 },
  { name: "stage 12 light: standings, 2 players", mode: "room", room: room("in_progress", "standings", { rounds: 2 }), globals: light, sizes: ALL_SIZES, waitMs: 2500 },
  {
    name: "stage 12 light: daily results (the Daily strip)",
    mode: "daily",
    daily: () => dailyFixture().after,
    globals: light,
    sizes: ALL_SIZES,
    go: async (page: Page) => {
      await page.locator("[data-daily-results]").click();
      await page.locator("[data-async-results]").waitFor({ timeout: 20_000 });
      await page.waitForTimeout(600);
    },
  },
];
