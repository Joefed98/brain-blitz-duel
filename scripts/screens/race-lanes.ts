/**
 * Stage 4 PR 4.8 (3 Dec 2026): the reveal's race lanes, drawn at every size for theme-check and no-wrap-check. An arcade
 * round's room reveal (Gemstone, its Room view) with 3, 6 and 16 players, and a puzzle round's (Box Six) with 6 players
 * and "Who's ahead" pressed, so the lanes cover the board. Found by scripts/area-screens.ts (name order).
 */
import type { Page } from "playwright";

import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

/** Presses the puzzle reveal's "Who's ahead" (the header button beside the speaker). */
const openLanes = async (page: Page): Promise<void> => {
  await page.locator("[data-race-lanes-toggle]").click();
  await page.waitForTimeout(400);
};

export default function raceLanesScreens(): ThemeScreen[] {
  return [
    ...[3, 6, 16].map(
      (players): ThemeScreen => ({
        name: `race lanes: arcade reveal, ${players} players`,
        mode: "room",
        plain: true,
        room: room("in_progress", "reveal", { arcade: true, players, revealParts: true }),
        waitMs: 2000,
        sizes: ALL_SIZES,
      }),
    ),
    {
      name: "race lanes: puzzle reveal, 6 players, who's ahead",
      mode: "room",
      plain: true,
      room: room("in_progress", "reveal", { players: 6 }),
      waitMs: 1500,
      sizes: ALL_SIZES,
      go: openLanes,
    },
  ];
}
