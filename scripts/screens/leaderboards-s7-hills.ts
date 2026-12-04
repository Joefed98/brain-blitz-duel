/**
 * Stage 7, PR 6 (4 Dec 2026; docs/leaderboards.md "King of the Hill"): the hill on the Games tab and a game's page, for
 * theme-check and no-wrap-check: the catalogue with kings over the tiles (yours, a hidden one, long names), a puzzle's
 * hill (the king's card, the top 5 with times, your best outside it), an arcade game's hill with a hidden king and you
 * inside the top 5, and a hill nobody has climbed. Dark and light at every size. Stand-in answers from
 * scripts/hills-fixture.ts, served by scripts/safe-area-harness.tsx. Found by scripts/area-screens.ts.
 */
import type { Page } from "playwright";

import { gamesProgressFixture } from "./games";
import { hillsFixture } from "../hills-fixture";
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";

const toPanel = async (page: Page) => {
  const panel = page.locator("[data-hill-panel]");
  await panel.waitFor({ timeout: 15_000 });
  await page.locator("[data-hill-panel] [data-hill-rule-line]").waitFor({ timeout: 15_000 });
  await panel.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
};
const toKings = async (page: Page) => {
  await page.locator("[data-hill-king]").first().waitFor({ timeout: 15_000 });
  await page.waitForTimeout(300);
};

const base = { globals: { __harnessProgress: gamesProgressFixture(), __harnessHills: hillsFixture() } };

const DARK: ThemeScreen[] = [
  { name: "hills s7: catalogue with kings", mode: "practice", ...base, waitMs: 600, go: toKings },
  { name: "hills s7: a puzzle's hill", mode: "practice", plain: true, search: { page: "tubes" }, ...base, waitMs: 900, go: toPanel },
  { name: "hills s7: an arcade hill, hidden king", mode: "practice", plain: true, search: { page: "pool" }, ...base, waitMs: 900, go: toPanel },
  { name: "hills s7: an empty hill", mode: "practice", plain: true, search: { page: "tilt" }, ...base, waitMs: 900, go: toPanel },
];

/** Every screen above, dark then light, at every size. */
export default (): ThemeScreen[] => [
  ...DARK.map((s) => ({ ...s, sizes: ALL_SIZES })),
  ...DARK.map((s) => ({ ...s, name: `${s.name}, light`, globals: { ...(s.globals ?? {}), __harnessTheme: "light" }, sizes: ALL_SIZES })),
];
