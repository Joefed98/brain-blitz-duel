/**
 * The Ranked roster (2 Jan 2027; docs/rated/README.md "A rating for every game") for theme-check and no-wrap-check, after
 * the core list (scripts/area-screens.ts finds this file): filled on both sides as signed, every game rated, the first
 * day with nothing rated, placement and the error; dark and light, every size.
 */
import type { Page } from "playwright";

import { ACCOUNT_FIXTURE, ALL_SIZES, type ThemeScreen } from "../theme-screens";

const arcade = async (page: Page) => {
  await page.locator("[data-roster-pool='arcade']").click();
  await page.waitForTimeout(300);
};
const roster = (name: string, screen: string, go?: (page: Page) => Promise<void>): ThemeScreen => ({
  name: `ranked roster: ${name}`, mode: "ranked-roster", plain: true, globals: { __harnessNavAccount: ACCOUNT_FIXTURE, __harnessRankedRoster: screen }, waitMs: 900, ...(go ? { go } : {}),
});

const DARK: ThemeScreen[] = [
  roster("Puzzles", "filled"),
  roster("Arcade", "filled", arcade),
  roster("every puzzle rated", "every"),
  roster("every arcade game rated", "every", arcade),
  roster("nothing rated yet", "empty"),
  roster("nothing rated yet, Arcade never played", "empty", arcade),
  roster("in placement", "placing"),
  roster("couldn’t load", "error"),
];

export default (): ThemeScreen[] => [
  ...DARK.map((s) => ({ ...s, sizes: ALL_SIZES })),
  ...DARK.map((s) => ({ ...s, name: `${s.name}, light`, globals: { ...(s.globals ?? {}), __harnessTheme: "light" }, sizes: ALL_SIZES })),
];
