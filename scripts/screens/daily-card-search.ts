/**
 * The Daily Puzzle's results card and the radar search (25 Dec 2026; docs/design/daily-card-search/README.md) for
 * theme-check and no-wrap-check, dark and light at every size: the signed days, a row open, a day cut short by midnight,
 * the shared picture's sheet, and the search from its start to the opponent's card. Found by scripts/area-screens.ts.
 */
import type { Page } from "playwright";

import type { HarnessRadar } from "../rated-fixture";
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";
import { dailyCardDay, dailyCardGlobals, type DayName } from "./daily-card-search-fixture";

/** Opens the results and waits for the last row's squares. */
export const openCard = async (page: Page) => {
  await page.locator("[data-daily-results]").click();
  await page.locator("[data-daily-card-page] [data-daily-tile]").first().waitFor({ timeout: 20_000 });
  await page.waitForTimeout(1_700);
};
const openRow = async (page: Page) => {
  await openCard(page);
  await page.locator("[data-daily-tile] button").nth(1).click();
  await page.locator("[data-daily-detail]").waitFor({ timeout: 10_000 });
  await page.waitForTimeout(600);
};
export const openShare = async (page: Page) => {
  await openCard(page);
  await page.locator("[data-share-button]").click();
  await page.locator("[data-share-preview]").waitFor({ timeout: 30_000 });
  await page.waitForTimeout(1_300);
};
const daily = (name: string, day: DayName, rank: number | null, go = openCard): ThemeScreen => ({ name: `daily card: ${name}`, mode: "daily", daily: () => dailyCardDay(day), globals: rank === null ? {} : dailyCardGlobals(rank), go });

/** Holds the page's clock `into` the found moment, which starts a minute after the page (rated-fixture.tsx). */
const holdFound = (into: number) => async (page: Page) => {
  await page.locator("[data-search-state='found']").waitFor({ timeout: 20_000 });
  await page.evaluate((ms) => {
    const at = Number(document.querySelector("[data-found-from]")!.getAttribute("data-found-from")) + ms;
    Date.now = () => at;
  }, into);
  await page.waitForTimeout(400);
};
const radar = (name: string, opts: HarnessRadar, go?: (page: Page) => Promise<void>): ThemeScreen => ({
  name: `radar: ${name}`,
  mode: "rated",
  plain: true,
  globals: { __harnessRated: { screen: "radar" }, __harnessRadar: opts },
  waitMs: 900,
  ...(go ? { go } : {}),
});

const DARK: ThemeScreen[] = [
  daily("perfect", "perfect", 1),
  daily("middling", "middling", 61),
  daily("poor, one missed", "poor", 198),
  daily("long names", "long", 61),
  daily("a guest", "middling", null),
  daily("closed at midnight", "closed", 61),
  daily("a row open", "middling", 61, openRow),
  daily("the share sheet", "middling", 61, openShare),
  radar("searching", { from: 5_000 }),
  radar("a long wait", { from: 30_000 }),
  radar("no rating yet", { from: 3_000, unplaced: true }),
  radar("found", { farFound: true }, holdFound(1_350)),
  radar("found, a recorded run", { farFound: true, as: "recorded" }, holdFound(1_350)),
  radar("found, a placement match", { farFound: true, as: "placement", unplaced: true }, holdFound(1_350)),
  { name: "radar: failed", mode: "rated", plain: true, globals: { __harnessRated: { screen: "radar-failed" } }, waitMs: 900 },
];

/** Every screen above, dark then light, at every size. */
export default (): ThemeScreen[] => [
  ...DARK.map((s) => ({ ...s, sizes: ALL_SIZES })),
  ...DARK.map((s) => ({ ...s, name: `${s.name}, light`, globals: { ...(s.globals ?? {}), __harnessTheme: "light" }, sizes: ALL_SIZES })),
];
