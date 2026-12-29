/**
 * Stage 10 PR 10.6 (5 Dec 2026, docs/stage10-tab-pages/README.md): You's Brain profile (the puzzle categories) and Game
 * profile (the arcade groups), each a radar and compare bars, for theme-check and no-wrap-check after the core list
 * (scripts/area-screens.ts finds this file). The gallery's figures (scripts/screens/brain-fixture.ts): every puzzle
 * category scored; Retro, Action and Cards & Board scored on the arcade side, Strategy and Sports still to show (faint);
 * with every median, some still to come and none yet; dark and light. A phone or tablet shows one profile under the
 * Puzzles | Arcade switch, a computer both. Every size.
 */
import type { Page } from "playwright";

import { ACCOUNT_FIXTURE, ALL_SIZES, type ThemeScreen } from "../theme-screens";
import { BRAIN_MEDIANS, BRAIN_MEDIANS_SOME, BRAIN_PROGRESS } from "./brain-fixture";
import { YOU_BADGES, YOU_LOOK } from "./you-fixture";

/** The profiles are behind a row of You (24 Dec 2026, the platform Final). */
const openProfiles = async (page: Page) => {
  if ((await page.locator("[data-brain-profile]").count()) === 0) await page.locator("[data-profile-row='profiles']").click();
  await page.locator("[data-brain-profile]").first().waitFor({ timeout: 10_000 });
};
const to = (selector: string) => async (page: Page) => {
  await openProfiles(page);
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
};
/** The Arcade side (a computer shows it already, beside Puzzles). */
const arcade = (selector: string) => async (page: Page) => {
  await openProfiles(page);
  const option = page.locator("[data-profile-option='arcade']");
  if (await option.count()) await option.click();
  await page.locator("[data-brain-profile='arcade']").waitFor({ timeout: 10_000 });
  await to(selector)(page);
};

export default (): ThemeScreen[] => {
  const account = {
    __harnessNavAccount: ACCOUNT_FIXTURE,
    __DUELZ_RATED_WINS__: { played: 71, wins: 41 },
    __harnessCustomise: YOU_LOOK,
    __harnessProfile: { badges: YOU_BADGES, progress: BRAIN_PROGRESS },
  };
  const all = { ...account, __harnessBrainMedians: BRAIN_MEDIANS };
  const some = { ...account, __harnessBrainMedians: BRAIN_MEDIANS_SOME };
  const light = { __harnessTheme: "light" };
  return (
    [
      { name: "brain s10: the brain profile's radar, every UK median", mode: "profile", globals: all, waitMs: 1200, go: to("[data-brain-radar]") },
      { name: "brain s10: the brain profile's bars", mode: "profile", globals: all, waitMs: 1200, go: to(".yu-brain-bars") },
      { name: "brain s10: the game profile's radar, two families still to show", mode: "profile", globals: all, waitMs: 1200, go: arcade("[data-brain-profile='arcade'] [data-brain-radar]") },
      { name: "brain s10: the game profile's bars", mode: "profile", globals: all, waitMs: 1200, go: arcade("[data-brain-profile='arcade'] .yu-brain-bars") },
      { name: "brain s10: the game profile, two medians still to come", mode: "profile", globals: some, waitMs: 1200, go: arcade("[data-brain-profile='arcade'] [data-brain-radar]") },
      { name: "brain s10: no UK median yet", mode: "profile", globals: account, waitMs: 1200, go: to(".yu-brain-bars") },
      { name: "brain s10 light: the brain profile's radar, every UK median", mode: "profile", globals: { ...all, ...light }, waitMs: 1200, go: to("[data-brain-radar]") },
      { name: "brain s10 light: the game profile's bars", mode: "profile", globals: { ...all, ...light }, waitMs: 1200, go: arcade("[data-brain-profile='arcade'] .yu-brain-bars") },
    ] as ThemeScreen[]
  ).map((s) => ({ ...s, sizes: ALL_SIZES }));
};
