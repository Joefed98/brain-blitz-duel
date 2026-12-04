/**
 * Stage 10 PR 10.4 (4 Dec 2026, docs/stage10-tab-pages/README.md): Compete's standing, the tier's wash and the
 * Tournaments section, for theme-check and no-wrap-check after the core list (scripts/area-screens.ts finds this file).
 * A placed Volt player with tournaments open (the strip; dark and light), the week's schedule opened under it, a Storm
 * player's wash, a placement player (no wash), and a player neither ranked play nor tournaments are open to (the calm
 * panel with today's Daily place, the calm card; dark as an account, light as a guest). Every size.
 */
import type { Page } from "playwright";

import { FIXED_NOW } from "../fixed-clock";
import { boardsFixture } from "../leaderboards-fixture";
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";
import { tierFor } from "../../src/lib/rated/tiers";
import { PROFILE_RATED } from "./profile-fixture";
import { hubFixture } from "./tournaments";

const OPEN = { __DUELZ_ALLOW_TOURNAMENTS__: true };
const ACCOUNT = {
  kind: "account", userId: "00000000-0000-4000-8000-000000000042", username: "Me_Here", colour: 4, playerNumber: 42,
  founding: true, country: "GB", createdAt: "2026-10-10T12:00:00.000Z", status: "active", isUnder18: false, deletion: null,
  rename: { kind: "free" }, email: "me@example.com",
};

/** A placed player at `rating` (the fixture's Volt II player moved up or down the ladder). */
function ratedAt(rating: number) {
  const rank = { ...tierFor(rating, null), rating };
  return { ...PROFILE_RATED, me: { ...PROFILE_RATED.me, rank }, standing: { ...PROFILE_RATED.standing, rank } };
}
const PLACEMENT = {
  ...PROFILE_RATED,
  me: { ...PROFILE_RATED.me, rank: null },
  standing: { state: "placement", results: ["won", "lost"], puzzles: { rating: null, matches: 1 }, arcade: { rating: null, matches: 1 } },
};

/**
 * The scheduled public games these screens draw: the harness's own two, the second with a shorter title, so the
 * review frames show no name cut short with an ellipsis (the harness's default title is long on purpose).
 */
const day = (offset: number) => new Date(FIXED_NOW + offset * 86_400_000).toISOString().slice(0, 10);
const PUBLIC_GAMES = [
  { date: day(2), time: "19:00", lobbyOpens: "18:45", rounds: 6, roomCode: "PLAY", title: "Saturday night quiz" },
  { date: day(9), time: "20:30", lobbyOpens: "20:15", rounds: 7, roomCode: "PLAY", title: "The weekend final" },
];

const openSchedule = async (page: Page) => {
  await page.locator("[data-compete-schedule-toggle]").click();
  await page.locator("[data-tournament-schedule]").waitFor({ timeout: 10_000 });
  await page.locator("[data-tournament-schedule]").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
};

export default (): ThemeScreen[] => {
  const boards = { __harnessBoards: boardsFixture(), __DUELZ_PUBLIC_GAMES__: PUBLIC_GAMES };
  const volt = { ...OPEN, ...boards, __harnessTournamentHub: hubFixture(), __harnessRatedStatus: PROFILE_RATED };
  const light = { __harnessTheme: "light" };
  return (
    [
      { name: "compete s10: the standing, its wash and the strip", mode: "tournaments", globals: volt, waitMs: 1200 },
      { name: "compete s10 light: the standing, its wash and the strip", mode: "tournaments", globals: { ...volt, ...light }, waitMs: 1200 },
      { name: "compete s10: the week's schedule under the strip", mode: "tournaments", globals: volt, waitMs: 1200, go: openSchedule },
      { name: "compete s10: a Storm player's wash", mode: "tournaments", globals: { ...volt, __harnessRatedStatus: ratedAt(1914) }, waitMs: 1200 },
      { name: "compete s10: placement, no wash", mode: "tournaments", globals: { ...volt, __harnessRatedStatus: PLACEMENT }, waitMs: 1200 },
      { name: "compete s10: not open, the calm panel and card", mode: "tournaments", globals: { ...boards, __harnessNavAccount: ACCOUNT }, waitMs: 1200 },
      { name: "compete s10 light: not open, a guest", mode: "tournaments", globals: { ...boards, ...light }, waitMs: 1200 },
    ] as ThemeScreen[]
  ).map((s) => ({ ...s, sizes: ALL_SIZES }));
};
