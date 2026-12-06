/**
 * Stage 7, PR 3 (4 Dec 2026; docs/leaderboards.md "Tier moments"): the rated result's tier moments, for theme-check
 * and no-wrap-check. The full-screen promotion over the result, the result under it after Continue ("Up from Volt I"),
 * a division up, the kind demotion, the floor grace's last match, and the sealed emblem while placing. Each drawn dark
 * and light at every size, from scripts/rated-fixture.tsx (W3a's real tier views). Found by scripts/area-screens.ts.
 */
import type { Page } from "playwright";

import { ALL_SIZES, type ThemeScreen } from "../theme-screens";

const rated = (screen: string) => ({ mode: "rated" as const, plain: true, globals: { __harnessRated: { screen } } });
const momentOpen = async (page: Page) => {
  await page.locator("[data-tier-moment='promoted'] [data-tier-moment-continue]").waitFor({ timeout: 10_000 });
  await page.waitForTimeout(2200);
};
const continueOn = async (page: Page) => {
  await page.locator("[data-tier-moment-continue]").click();
  await page.locator("[data-tier-move='promoted']").waitFor({ timeout: 10_000 });
  await page.waitForTimeout(400);
};

const DARK: ThemeScreen[] = [
  { name: "rated s7: promoted, full screen", ...rated("result-promoted"), go: momentOpen },
  { name: "rated s7: promoted, the result after Continue", ...rated("result-promoted"), go: continueOn },
  { name: "rated s7: a division up", ...rated("result-division-up"), waitMs: 1600 },
  { name: "rated s7: the kind demotion", ...rated("result-demoted"), waitMs: 1600 },
  { name: "rated s7: the last grace match", ...rated("result-grace-last"), waitMs: 1600 },
  { name: "rated s7: the sealed emblem while placing", ...rated("home-placement"), waitMs: 800 },
];

/** Every screen above, dark then light, at every size. */
export default (): ThemeScreen[] => [
  ...DARK.map((s) => ({ ...s, sizes: ALL_SIZES })),
  ...DARK.map((s) => ({ ...s, name: `${s.name}, light`, globals: { ...(s.globals ?? {}), __harnessTheme: "light" }, sizes: ALL_SIZES })),
];
