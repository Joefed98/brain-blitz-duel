/**
 * The head to head (30 Dec 2026): the reveal's "who's ahead" in a room of two with the pace (pace:1), drawn at every size for
 * theme-check and no-wrap-check: an arcade round's Room view and a puzzle round's with "Who's ahead" pressed, one name long.
 * Found by scripts/area-screens.ts (name order).
 */
import type { Page } from "playwright";

import { stampRoom } from "../../src/lib/duel/momentTimings";
import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

const settings = stampRoom([], "room");
/** Both columns up and the line under them said. */
const landed = async (page: Page): Promise<void> => {
  await page.waitForSelector("[data-h2h-line][data-on]", { timeout: 20_000 });
  await page.waitForTimeout(400);
};

export default function headToHeadScreens(): ThemeScreen[] {
  return [
    {
      name: "head to head: arcade reveal, 2 players",
      mode: "room",
      plain: true,
      room: room("in_progress", "reveal", { arcade: true, players: 2, revealParts: true, settings }),
      waitMs: 500,
      go: landed,
      sizes: ALL_SIZES,
    },
    {
      name: "head to head: puzzle reveal, 2 players, who's ahead",
      mode: "room",
      plain: true,
      room: room("in_progress", "reveal", { players: 2, settings }),
      waitMs: 500,
      sizes: ALL_SIZES,
      go: async (page) => {
        const toggle = page.locator("[data-race-lanes-toggle]");
        if ((await toggle.getAttribute("aria-pressed")) !== "true") await toggle.click();
        await landed(page);
      },
    },
  ];
}
