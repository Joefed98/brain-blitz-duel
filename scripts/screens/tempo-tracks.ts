/**
 * Tempo's page in Practice with its track row (beatRev 16, 22 Dec 2026): shuffle or one of the tracks, dark and light,
 * at every size. Drawn by theme-check and no-wrap-check after the core list (scripts/area-screens.ts finds this file).
 */
import type { Page } from "playwright";

import { ALL_SIZES, type ThemeScreen } from "../theme-screens";
import { gamesProgressFixture } from "./games";

const pickTrack = async (page: Page) => {
  await page.locator("[data-track-option='neonhighway']").click();
  await page.locator("[data-track-option='neonhighway'][aria-checked='true']").waitFor({ timeout: 10_000 });
  await page.waitForTimeout(200);
};

export default (): ThemeScreen[] => {
  const data = { __harnessProfile: { progress: gamesProgressFixture() } };
  const base = { mode: "practice", plain: true, waitMs: 900, search: { page: "beat" }, sizes: ALL_SIZES, go: pickTrack } as const;
  return [
    { ...base, name: "tempo tracks: game page", globals: data },
    { ...base, name: "tempo tracks light: game page", globals: { ...data, __harnessTheme: "light" } },
  ] as ThemeScreen[];
};
