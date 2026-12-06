/**
 * Stage 9 PR 1's screens (docs/stage9-rooms-tournaments/README.md) for theme-check and no-wrap-check: the room
 * settings sheet's Format and Extras (drawn only while room formats are on, stood in here by
 * `__DUELZ_ROOM_FORMATS__`; off for real players, so their sheet is unchanged) and a format room's lobby summary.
 * Every size. Drawn after the core list (scripts/area-screens.ts finds this file).
 */
import type { Page } from "playwright";

import { ALL_SIZES, room, type ThemeScreen } from "../theme-screens";

const FORMATS_ON = { __DUELZ_ROOM_FORMATS__: true };

/** Opens the sheet and scrolls its Format section into view. */
const openFormat = (then?: (page: Page) => Promise<void>) => async (page: Page) => {
  await page.locator("[data-room-settings]").click();
  await page.locator("[data-room-settings-sheet]").waitFor({ timeout: 10_000 });
  await page.locator("[data-room-format]").waitFor({ timeout: 10_000 });
  if (then) await then(page);
  await page.locator("[data-room-extras]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
};

export const ROOM_FORMAT_SCREENS = (): ThemeScreen[] => [
  {
    name: "room formats: settings sheet, veto and underdog’s pick",
    mode: "room",
    room: room("waiting", "starting", { players: 3 }),
    globals: FORMATS_ON,
    sizes: ALL_SIZES,
    go: openFormat(async (page) => {
      await page.locator("[data-room-extra='veto']").click();
      await page.locator("[data-room-extra='underdog']").click();
    }),
  },
  {
    name: "room formats: settings sheet, knockout",
    mode: "room",
    room: room("waiting", "starting", { players: 3 }),
    globals: FORMATS_ON,
    sizes: ALL_SIZES,
    go: openFormat(async (page) => {
      await page.locator("[data-room-mode='knockout']").click();
      await page.locator("[data-room-extra='mystery']").click();
    }),
  },
  {
    name: "room formats: lobby, a knockout room",
    mode: "room",
    room: room("waiting", "starting", {
      host: "u2",
      players: 3,
      settings: ["word", "pattern", "logic", "retro", "action", "rounds:6", "groups:2", "format:knockout", "extra:veto", "extra:mystery"],
    }),
    globals: FORMATS_ON,
    sizes: ALL_SIZES,
  },
];

/** This area's screens for theme-check and no-wrap-check (the area-file shape, scripts/area-screens.ts). */
export default (): ThemeScreen[] => ROOM_FORMAT_SCREENS();
