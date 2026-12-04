/**
 * Stage 10 PR 10.1 (3 Dec 2026, docs/stage10-tab-pages/README.md): Home's today's three with every card ticked and the
 * streak's flame lit (a Daily played today, the Featured game played today), dark and light, at every size. The
 * untouched states (nothing played yet, the flame outlined) are home-play.ts's screens. Drawn by theme-check and
 * no-wrap-check after the core list (scripts/area-screens.ts finds this file).
 */
import { gameOfTheDay } from "../../src/lib/duel/gameOfTheDay";
import { dailyFixture } from "../daily-fixture";
import { FIXED_NOW } from "../fixed-clock";
import { ukDayKey } from "../../src/lib/duel/daily";
import { ALL_SIZES, type ThemeScreen } from "../theme-screens";

/** The screens' own day (theme-check draws on the fixed clock) and its game of the day, played. */
const day = ukDayKey(FIXED_NOW);
const played = { __harnessFeaturedToday: { day, type: gameOfTheDay(day), played: true } };

export default (): ThemeScreen[] =>
  [
    { name: "home s10: today's three ticked, the flame lit", mode: "home", daily: () => dailyFixture().after, globals: played, waitMs: 800 },
    { name: "home s10 light: today's three ticked, the flame lit", mode: "home", daily: () => dailyFixture().after, globals: { ...played, __harnessTheme: "light" }, waitMs: 800 },
  ].map((s) => ({ ...s, sizes: ALL_SIZES }) as ThemeScreen);
