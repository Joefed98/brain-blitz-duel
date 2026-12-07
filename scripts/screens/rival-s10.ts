/**
 * Stage 10 PR 10.7 (5 Dec 2026): Home's rival line, under the hero: a friend just above you on today's Daily, the player
 * just above you on the Daily top 100 (a 16-character name), the nudge before you've played, and no line, dark and
 * light, at every size. An account's Home (window.__harnessPass's account), a returning device whose last answer had
 * a line (the harness reserves its space). Drawn by theme-check and no-wrap-check after the core list
 * (scripts/area-screens.ts finds this file).
 */
import { passFixture } from "../pass-fixture";
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";
import { RIVAL_FRIEND, RIVAL_NEAR, RIVAL_NONE, RIVAL_NUDGE } from "./rival-fixture";

export default (): ThemeScreen[] => {
  const pass = passFixture();
  const home = (rival: unknown, light = false) => ({
    __harnessPass: pass,
    __harnessRival: rival,
    ...(light ? { __harnessTheme: "light" } : {}),
  });
  return (
    [
      { name: "home s10: rival line, a friend above you on today's Daily", mode: "home", globals: home(RIVAL_FRIEND), waitMs: 900 },
      { name: "home s10: rival line, the player above you on the Daily top 100", mode: "home", globals: home(RIVAL_NEAR), waitMs: 900 },
      { name: "home s10: rival line, a nudge before today's Daily", mode: "home", globals: home(RIVAL_NUDGE), waitMs: 900 },
      { name: "home s10: rival line, none", mode: "home", globals: home(RIVAL_NONE), waitMs: 900 },
      { name: "home s10 light: rival line, the player above you on the Daily top 100", mode: "home", globals: home(RIVAL_NEAR, true), waitMs: 900 },
      { name: "home s10 light: rival line, a nudge before today's Daily", mode: "home", globals: home(RIVAL_NUDGE, true), waitMs: 900 },
    ] as ThemeScreen[]
  ).map((s) => ({ ...s, sizes: ALL_SIZES }));
};
