/**
 * The Games front (24 Dec 2026, the platform Final; docs/design/tabs-final-build/README.md) for theme-check and
 * no-wrap-check: the Arcade side of the front, and a mood's own list. Every size.
 */
import type { Page } from "playwright";

import { ALL_SIZES, type ThemeScreen } from "../theme-screens";

const arcade = async (page: Page) => {
  await page.locator("[data-games-side-option='arcade']").click();
  await page.locator("[data-games-shelf='reflex']").waitFor({ timeout: 10_000 });
};

export default (): ThemeScreen[] =>
  (
    [
      { name: "games front: the Arcade side", mode: "practice", go: arcade },
      {
        name: "games front: Pure reflex, a mood's own list",
        mode: "practice",
        go: async (page: Page) => {
          await arcade(page);
          await page.locator("[data-games-shelf='reflex']").click();
          await page.locator("[data-games-list='reflex']").waitFor({ timeout: 10_000 });
        },
      },
    ] as ThemeScreen[]
  ).map((s) => ({ ...s, sizes: ALL_SIZES }));
