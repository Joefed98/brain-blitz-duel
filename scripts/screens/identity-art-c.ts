/**
 * The identity art's PR C screens (S5 lane E, 29 Nov 2026): the room's podium with awards earned (each award's
 * medallion beside its title) and Profile with a gold, a silver and a bronze trophy in its cabinet, so the awards and
 * the trophies are drawn by theme-check and no-wrap-check and the shot tool (scripts/shots/identity-shots.ts --kind=award,
 * trophy). Drawn after the core list (scripts/area-screens.ts finds this file).
 */
import type { Page } from "playwright";

// Imported after theme-screens has loaded (it imports the area files): ACCOUNT_FIXTURE is only read inside the function.
import { ACCOUNT_FIXTURE, TOURNAMENTS_OPEN, room, type ThemeScreen } from "../theme-screens";

export default function identityArtCScreens(): ThemeScreen[] {
  return [
    {
      name: "identity art: podium with awards, 10 players",
      mode: "room",
      // The leader takes every round with a perfect 200 (Perfectionist), the others climb and close in around it.
      // Hover's rounds (2, 4, 6) carry a near miss for one player: 9 of 10 barriers passed is one left, so So Close is earned too.
      room: () => {
        const fixture = room("finished", "result", {
          players: 10,
          rounds: 6,
          arcadeType: "hover",
          scores: (slot, round) => (slot === 1 ? 200 : slot === 2 ? 190 - round : slot === 3 ? (round < 4 ? 60 : 195) : 100 - slot * 3),
        })();
        return {
          ...fixture,
          results: fixture.results.map((r) =>
            r.player_slot === 4 && r.round_number === 4 ? { ...r, extra: { gates: 9, totalGates: 10 } } : r,
          ),
        };
      },
      waitMs: 3200,
    },
    {
      name: "identity art: profile with trophies",
      mode: "profile",
      globals: {
        ...TOURNAMENTS_OPEN,
        __harnessNavAccount: ACCOUNT_FIXTURE,
        __harnessTrophies: [
          { eventId: "arena:2026-10-24:2000", kind: "arena", medal: "gold", title: "Evening Arena, 1st", place: 1, awardedAt: 3 },
          { eventId: "score_attack:2026-10-25", kind: "score_attack", medal: "silver", title: "Score Attack, 2nd", place: 2, awardedAt: 2 },
          { eventId: "arena:2026-10-26:1300", kind: "arena", medal: "bronze", title: "Lunchtime Arena, 3rd", place: 3, awardedAt: 1 },
        ],
      },
      waitMs: 1400,
      go: async (page: Page) => {
        await page.locator("[data-profile-row='medals']").click();
        await page.locator("[data-trophy-cabinet]").first().scrollIntoViewIfNeeded();
        await page.waitForTimeout(400);
      },
    },
  ];
}
