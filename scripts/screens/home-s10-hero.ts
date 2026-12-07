/**
 * Stage 10 PR 10.2 (3 Dec 2026, docs/stage10-tab-pages/README.md): Home's adaptive hero in the two states the other
 * Home screens don't reach: a friend's challenge waiting (dark) and a live event entered (light), at every size. Pick
 * up where you left off and a new player's first game are home-play.ts's screens (a device with games played, a new
 * guest); ranked play's two states are home-play.ts's too. Drawn by theme-check and no-wrap-check after the core list
 * (scripts/area-screens.ts finds this file).
 */
import { FIXED_NOW } from "../fixed-clock";
import { passFixture } from "../pass-fixture";
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";
import { HOME_RATED_STATUS } from "./home-play";
import { hubFixture } from "./tournaments";

const overview = (challenges: unknown[]) => ({
  friends: [],
  incoming: [],
  outgoing: [],
  invites: [],
  challenges,
  blocked: [],
  count: 1,
  cap: 200,
  showOnline: true,
  showOnlineSetting: null,
  adult: true,
});

/** A challenge from a friend with the longest name a username can have, closing in two days on the fixed clock. */
const CHALLENGE = {
  id: "00000000-0000-4000-8000-000000000031",
  username: "Sam_Volt_Speedrun",
  colour: 12,
  playerNumber: 131,
  founding: false,
  code: "K7QM2X",
  at: new Date(FIXED_NOW - 3_600_000).toISOString(),
  expiresAt: new Date(FIXED_NOW + 2 * 86_400_000 + 600_000).toISOString(),
  look: { cardArt: "card-art.bolt-stripes", frame: "frame.plain", nameColour: null, avatar: { id: "apex", colour: 12, gem: null }, title: "rookie", badges: [] },
};

export default (): ThemeScreen[] => {
  // The harness signs Home's account in from window.__harnessPass (its pass card shows too, as on the other Home screens).
  const pass = passFixture();
  const account = pass.account;
  return (
    [
      {
        name: "home s10: hero, a friend's challenge waiting",
        mode: "home",
        globals: { __harnessPass: pass, __harnessFriends: { account, overview: overview([CHALLENGE]), profile: null }, __harnessRatedStatus: HOME_RATED_STATUS },
        waitMs: 900,
      },
      {
        name: "home s10 light: hero, a live event entered",
        mode: "home",
        globals: {
          __harnessPass: pass,
          __harnessFriends: { account, overview: overview([]), profile: null },
          __harnessRatedStatus: HOME_RATED_STATUS,
          __DUELZ_ALLOW_TOURNAMENTS__: true,
          __harnessTournamentHub: hubFixture(),
          __harnessTheme: "light",
        },
        waitMs: 900,
      },
    ] as ThemeScreen[]
  ).map((s) => ({ ...s, sizes: ALL_SIZES }));
};
