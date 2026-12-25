/** The signed room moments (24 Dec 2026) in the real room screen, at every phone size: theme-check and no-wrap-check draw them. */
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";

import { MOMENT_SHOTS, judgeMoment, momentScreen } from "./room-moments-fixture";

export default function roomMomentScreens(): ThemeScreen[] {
  return [
    ...MOMENT_SHOTS.map((shot) => momentScreen(shot, "dark", ALL_SIZES)),
    {
      name: "room moments: rated, opponent found",
      mode: "rated",
      plain: true,
      globals: { __harnessRated: { screen: "found" } },
      sizes: ALL_SIZES,
      // Its start is a minute after the page's (rated-fixture.tsx): the clock stands still 1,150 ms into it.
      go: async (page) => {
        await page.locator("[data-moment='found']").waitFor({ timeout: 20_000 });
        await page.evaluate(() => {
          const at = Number(document.querySelector("[data-found-from]")!.getAttribute("data-found-from")) + 1_150;
          Date.now = () => at;
        });
        await page.waitForTimeout(400);
        await page.evaluate(judgeMoment);
      },
      waitMs: 400,
    },
  ];
}
