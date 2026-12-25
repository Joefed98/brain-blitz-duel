/**
 * The career page and the match report (25 Dec 2026; docs/rated/career.md) for theme-check and no-wrap-check, after the
 * core list (scripts/area-screens.ts finds this file): every tab, the empty and partial histories, 16-character names,
 * another player's page, and the report won, lost, in placement and against a recorded run; dark and light, every size.
 */
import type { Page } from "playwright";

import { ACCOUNT_FIXTURE, ALL_SIZES, type ThemeScreen } from "../theme-screens";
import { YOU_BADGES } from "./you-fixture";

const base = { __harnessNavAccount: ACCOUNT_FIXTURE, __harnessProfile: { badges: YOU_BADGES } };
const career = (name: string, screen: string, go?: (page: Page) => Promise<void>): ThemeScreen => ({
  name: `career: ${name}`, mode: "career", plain: true, globals: { ...base, __harnessCareer: { screen } }, waitMs: 900, ...(go ? { go } : {}),
});
const report = (name: string, kind: string): ThemeScreen => ({ name: `match report: ${name}`, mode: "career", plain: true, globals: { ...base, __harnessCareer: { report: kind } }, waitMs: 900 });
const tab = (label: string) => async (page: Page) => {
  await page.locator(".cr-seg").getByText(label, { exact: true }).click();
  await page.waitForTimeout(300);
};
const all = (more: string) => async (page: Page) => {
  await page.locator(`[data-career-more='${more}']`).click();
  await page.waitForTimeout(300);
};

const DARK: ThemeScreen[] = [
  career("overview", "full"),
  career("overview, 16-character names", "long", all("matches")),
  career("Games", "long", tab("Games")),
  career("Games, every best score", "long", async (page) => {
    await tab("Games")(page);
    await all("best")(page);
  }),
  career("Rivals", "long", tab("Rivals")),
  career("two placement matches in", "placing"),
  career("no matches yet", "none"),
  career("no matches yet, Rivals", "none", tab("Rivals")),
  career("the first stored rating", "first"),
  career("a new season", "season"),
  career("hidden, deleted, a guest, a draw and 8 players", "mixed"),
  career("another player", "theirs"),
  career("another player, not placed", "theirs-unrated"),
  career("not available", "unavailable"),
  report("won", "won"),
  report("lost", "lost"),
  report("placement", "placement"),
  report("the last placement match", "placed"),
  report("16-character names", "long"),
  report("a recorded run, not rated", "recorded"),
  report("from the career page", "old"),
];

export default (): ThemeScreen[] => [
  ...DARK.map((s) => ({ ...s, sizes: ALL_SIZES })),
  ...DARK.map((s) => ({ ...s, name: `${s.name}, light`, globals: { ...(s.globals ?? {}), __harnessTheme: "light" }, sizes: ALL_SIZES })),
];
