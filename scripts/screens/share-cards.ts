/**
 * Stage 8 PR 6, the share sheet (14 Nov 2026 rules: an area file, drawn by theme-check and no-wrap-check at every size):
 * a room's podium with Share tapped, the sheet up with the room card as its preview, the Card / Link choice and Share,
 * dark and light. Found by scripts/area-screens.ts (name order).
 */
import type { Page } from "playwright";

import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

/** Taps the podium's Share and waits for the sheet's card. */
export const openShareSheet = async (page: Page): Promise<void> => {
  await page.locator("[data-share-button]").first().click();
  await page.locator("[data-share-preview]").waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1300);
};

export default function shareCardScreens(): ThemeScreen[] {
  const podium = room("finished", "result", { players: 10, rounds: 6 });
  return [
    { name: "share: sheet over the podium, 10 players", mode: "room", room: podium, waitMs: 3000, go: openShareSheet, sizes: ALL_SIZES },
    { name: "share light: sheet over the podium, 10 players", mode: "room", room: podium, waitMs: 3000, go: openShareSheet, globals: { __harnessTheme: "light" }, sizes: ALL_SIZES },
  ];
}
