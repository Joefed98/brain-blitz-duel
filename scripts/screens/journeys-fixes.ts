/**
 * The journeys fixes (Dec 2026; docs/audit-dec-2026/journeys-and-bugs.md B2–B17): the screens that now tell a failure
 * from "not found", ask the beta terms at the tap, say what the Daily archive is waiting for and so on. Drawn by
 * theme-check and no-wrap-check (scripts/area-screens.ts finds this file) and by `bun scripts/shots/journeys-fixes-shots.ts`
 * for the before and after pictures. A failing lookup is a window flag the harness reads (`__harnessLookupFails`,
 * `__harnessDealFails`, `__harnessBadgesFail`), so the screen shown is the one a dropped request leads to.
 */
import type { Page } from "playwright";

import { dailyFixture } from "../daily-fixture";
import { room, type ThemeScreen } from "../theme-screens";

const ACCOUNT = {
  kind: "account", userId: "00000000-0000-4000-8000-000000000042", username: "Me_Here", colour: 4, playerNumber: 42,
  founding: true, country: "GB", createdAt: "2026-10-10T12:00:00.000Z", status: "active", isUnder18: false, deletion: null,
  rename: { kind: "free" }, email: "me@example.com",
};

const click = (selector: string) => async (page: Page) => {
  await page.locator(selector).first().click();
  await page.waitForTimeout(700);
};

/** A room link whose room is `state`; the terms not yet agreed, so the page shows what a stranger meets. */
const roomLink = (name: string, preview: Record<string, unknown>, extra: Partial<ThemeScreen> = {}): ThemeScreen => ({
  name: `journeys: ${name}`,
  mode: "room",
  plain: true,
  room: room("waiting", "starting", { join: true }),
  query: "terms=0",
  globals: { __harnessPreview: preview },
  waitMs: 700,
  ...extra,
});

export default function journeysFixesScreens(): ThemeScreen[] {
  return [
    // B2: the Daily's first call fails (no fixture: the harness's status call throws).
    { name: "journeys: daily, the first call failed", mode: "daily", plain: true, waitMs: 900 },
    // B5: a lookup that fails is not "not found".
    roomLink("room link, the lookup failed", { found: true }, { globals: { __harnessLookupFails: true } }),
    { name: "journeys: challenge link, the lookup failed", mode: "onegame", plain: true, waitMs: 1200, globals: { __harnessParams: { code: "K7QM2X" }, __harnessLookupFails: true } },
    {
      name: "journeys: friend challenge link, the lookup failed",
      mode: "challenge",
      plain: true,
      search: { code: "K7QM2X" },
      query: "terms=0",
      globals: { __harnessLookupFails: true },
      waitMs: 1200,
    },
    // B3: a stranger is told a room is no good before the terms; with the terms still to agree to, and Not now.
    roomLink("room link, finished, terms not agreed", { found: true, roomCode: "ABCD", state: "finished", playerCount: 3, maxPlayers: 16 }),
    roomLink("room link, not found, terms not agreed", { found: false }),
    roomLink("room link, open, terms not agreed", { found: true, roomCode: "ABCD", state: "lobby", playerCount: 3, maxPlayers: 16 }),
    roomLink("room link, Join asks the terms", { found: true, roomCode: "ABCD", state: "lobby", playerCount: 3, maxPlayers: 16 }, { go: click("button[type=submit]") }),
    // B4: a deal that fails while online (Box Six in the place of Flash, retired 24 Dec 2026).
    { name: "journeys: game page, the deal failed", mode: "practice", plain: true, search: { page: "sudoku" }, globals: { __harnessDealFails: true }, waitMs: 900, go: click("[data-game-page-play]") },
    // B6: Create a room whose request fails with a library's own text.
    {
      name: "journeys: create a room, the request failed",
      mode: "rooms",
      plain: true,
      globals: { __harnessCreateFails: true },
      waitMs: 700,
      go: async (page) => {
        const name = page.locator("input").first();
        if (await name.count()) await name.fill("Sam");
        await page.getByRole("button", { name: /create a room/i }).first().click();
        await page.waitForTimeout(900);
      },
    },
    // B10: the archive while Plus isn't on sale.
    { name: "journeys: daily archive, Plus not open", mode: "dailyarchive", plain: true, globals: { __harnessNavAccount: ACCOUNT }, waitMs: 900 },
    // B13: the badges call fails.
    { name: "journeys: badges, the call failed", mode: "badges", plain: true, globals: { __harnessNavAccount: ACCOUNT, __harnessBadgesFail: true }, waitMs: 1200 },
    // B16: the Daily's round is open in another tab.
    {
      name: "journeys: daily, the round is open in another tab",
      mode: "daily",
      plain: true,
      daily: () => dailyFixture().before,
      waitMs: 900,
      go: async (page) => {
        await page.evaluate(() => localStorage.setItem("duelz-run-lease:v1:daily-room", JSON.stringify({ tab: "another-tab", at: Date.now() })));
        await page.locator("[data-daily-play]").first().click().catch(() => undefined);
        await page.waitForTimeout(900);
      },
    },
  ];
}
