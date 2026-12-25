/**
 * Stage 10 PR 10.5 (4 Dec 2026, docs/stage10-tab-pages/README.md): You's quiet Customise, the lit trophy shelf, the
 * badges four across and stars by game, for theme-check and no-wrap-check after the core list (scripts/area-screens.ts
 * finds this file). An account with nine badges and four families (dark and light, the top and scrolled to stars by
 * game, another family chosen), and a newer account with two badges and one family, each with its card equipped (Galaxy
 * and the gold frame for the first; a free card art for the newer). Every size.
 */
import type { Page } from "playwright";

import { ACCOUNT_FIXTURE, ALL_SIZES, type ThemeScreen } from "../theme-screens";
import { YOU_BADGES, YOU_BADGES_NEW, YOU_LOOK, YOU_LOOK_NEW, YOU_PROGRESS, YOU_PROGRESS_NEW, YOU_RATED } from "./you-fixture";

const to = (selector: string) => async (page: Page) => {
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
};
const family = (id: string) => async (page: Page) => {
  await page.locator("[data-you-stars-by='category']").click();
  await page.locator(`[data-you-family='${id}']`).click();
  await page.locator(`[data-you-stars='${id}']`).waitFor({ timeout: 10_000 });
  await to("[data-you-stars]")(page);
};

export default (): ThemeScreen[] => {
  const account = { __harnessNavAccount: ACCOUNT_FIXTURE, __DUELZ_RATED_WINS__: { played: 71, wins: 41 } };
  const full = { ...account, __harnessCustomise: YOU_LOOK, __harnessProfile: { badges: YOU_BADGES, progress: YOU_PROGRESS, rated: YOU_RATED } };
  const newer = { ...account, __harnessCustomise: YOU_LOOK_NEW, __harnessProfile: { badges: YOU_BADGES_NEW, progress: YOU_PROGRESS_NEW } };
  const light = { __harnessTheme: "light" };
  return (
    [
      { name: "you s10: the card, the shelf and the badges", mode: "profile", globals: full, waitMs: 1200, go: to("[data-you-badges]") },
      { name: "you s10: stars by game", mode: "profile", globals: full, waitMs: 1200, go: to("[data-you-stars]") },
      { name: "you s10: stars by game, Retro chosen", mode: "profile", globals: full, waitMs: 1200, go: family("retro") },
      { name: "you s10 light: the card, the shelf and the badges", mode: "profile", globals: { ...full, ...light }, waitMs: 1200, go: to("[data-you-badges]") },
      { name: "you s10 light: stars by game", mode: "profile", globals: { ...full, ...light }, waitMs: 1200, go: to("[data-you-stars]") },
      { name: "you s10: a newer account, two badges, one family", mode: "profile", globals: newer, waitMs: 1200, go: to("[data-you-stars]") },
    ] as ThemeScreen[]
  ).map((s) => ({ ...s, sizes: ALL_SIZES }));
};
