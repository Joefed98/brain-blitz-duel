/**
 * Stage 10 PR 10.6 (5 Dec 2026, docs/stage10-tab-pages/README.md): You's brain profile, the radar and the compare bars,
 * for theme-check and no-wrap-check after the core list (scripts/area-screens.ts finds this file). The gallery's figures
 * (scripts/screens/brain-fixture.ts) with every median, some medians still to come and none yet; dark and light. Every
 * size.
 */
import type { Page } from "playwright";

import { ACCOUNT_FIXTURE, ALL_SIZES, type ThemeScreen } from "../theme-screens";
import { BRAIN_MEDIANS, BRAIN_MEDIANS_SOME, BRAIN_PROGRESS } from "./brain-fixture";
import { YOU_BADGES, YOU_LOOK } from "./you-fixture";

const to = (selector: string) => async (page: Page) => {
  await page.locator(selector).first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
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
      { name: "brain s10: the radar, every UK median", mode: "profile", globals: all, waitMs: 1200, go: to("[data-brain-radar]") },
      { name: "brain s10: the compare bars", mode: "profile", globals: all, waitMs: 1200, go: to(".yu-brain-bars") },
      { name: "brain s10: two medians still to come", mode: "profile", globals: some, waitMs: 1200, go: to("[data-brain-radar]") },
      { name: "brain s10: no UK median yet", mode: "profile", globals: account, waitMs: 1200, go: to(".yu-brain-bars") },
      { name: "brain s10 light: the radar, every UK median", mode: "profile", globals: { ...all, ...light }, waitMs: 1200, go: to("[data-brain-radar]") },
      { name: "brain s10 light: the compare bars", mode: "profile", globals: { ...all, ...light }, waitMs: 1200, go: to(".yu-brain-bars") },
    ] as ThemeScreen[]
  ).map((s) => ({ ...s, sizes: ALL_SIZES }));
};
