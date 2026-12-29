/**
 * The tab pages' Final look (24 Dec 2026; docs/design/platform-round-one/final/ on codex/platform-final-dec23, with Joe's
 * changes of 24 Dec): the states the older area files don't draw, in dark and light at every size, for theme-check and
 * no-wrap-check after the core list (scripts/area-screens.ts finds this file): Home for a guest after a first game, Home
 * for a player whose ranked play is off (the return to practice), and a room just made, its host alone (the invite).
 * TABS_FINAL_FRAMES is the review sheets' list (scripts/shots/tabs-final-shots.ts): one frame a mockup.
 */
import type { Page } from "playwright";

import type { PracticeProgressView } from "../../src/lib/practice/progress";
import { ACCOUNT_FIXTURE, ALL_SIZES, room, type ThemeScreen } from "../theme-screens";
import compete from "./compete-s10";
import { moodsProgressFixture } from "./games-s10";
import homePlay from "./home-play";
import shopS10 from "./shop-s10";
import youS10 from "./you-s10";

const byName = (list: ThemeScreen[], name: string): ThemeScreen => {
  const found = list.find((s) => s.name === name);
  if (!found) throw new Error(`tabs-final: no screen named ${name}`);
  return found;
};

/** A device's recent practice games (newest first), read before the first paint. */
const withRecent = (recent: string[]) => async (page: Page) => {
  await page.evaluate((r) => localStorage.setItem("duelz-practice-recent:v1", JSON.stringify(r)), recent);
  await page.reload();
  await page.waitForSelector("[data-hp-banner='back']", { timeout: 30_000 });
  await page.waitForTimeout(800);
};

const level = (best: number) => ({ best, star: false, starScore: null });
const progress = (games: PracticeProgressView["games"]): PracticeProgressView => ({ games, stars: 0, gems: [], noteSeen: true, freshStartAt: null });

const LIGHT = { __harnessTheme: "light" };

function moments(): Record<"guest" | "return" | "invite", ThemeScreen> {
  const off = byName(homePlay(), "home: rated play off, last played");
  return {
    guest: {
      name: "tabs final: home, a guest after a first game",
      mode: "home",
      globals: { __harnessProgress: progress({ skyline: { easy: level(96) } }) },
      go: withRecent(["skyline"]),
      waitMs: 800,
    },
    return: {
      ...off,
      name: "tabs final: home, back to practice",
      globals: { ...off.globals, __harnessProgress: progress({ kakuro: { classic: level(162) }, freecell: { classic: level(171) }, nightshift: { classic: level(148) } }) },
      go: withRecent(["kakuro", "freecell", "nightshift", "sudoku"]),
    },
    invite: { name: "tabs final: a room just made, its host alone", mode: "room", room: room("waiting", "starting", { players: 1 }), globals: { __harnessNavAccount: ACCOUNT_FIXTURE }, waitMs: 800 },
  };
}

export function TABS_FINAL_FRAMES(): Record<string, ThemeScreen> {
  const home = byName(homePlay(), "home: an account with rated play, the pass and friends");
  return {
    home: { ...home, globals: { ...home.globals, __harnessProgress: progress({ kakuro: { classic: level(162) }, freecell: { classic: level(171) }, nightshift: { classic: level(148) } }) }, go: withRecentHome },
    games: { name: "games", mode: "practice", globals: { __harnessProgress: moodsProgressFixture() } },
    compete: byName(compete(), "compete s10: the standing, its wash and the strip"),
    shop: byName(shopS10(), "shop s10: the front, the set, Today and every shelf"),
    you: youFrame(),
    ...moments(),
  };
}

/** You with the Shop on (its coins in the header) and three games near a star, as the Final draws it. */
function youFrame(): ThemeScreen {
  const base = byName(youS10(), "you s10: the card, the shelf and the badges");
  const globals = base.globals as { __harnessProfile: { progress: PracticeProgressView } };
  const shop = byName(shopS10(), "shop s10: the front, the set, Today and every shelf").globals as Record<string, unknown>;
  const mine = globals.__harnessProfile.progress;
  const near = { freecell: { classic: level(171) }, nonogram: { classic: level(168) }, kakuro: { classic: level(162) } };
  return {
    ...base,
    globals: { ...shop, ...globals, __harnessProfile: { ...globals.__harnessProfile, progress: { ...mine, games: { ...mine.games, ...near } } } },
    go: async () => {},
  };
}

async function withRecentHome(page: Page) {
  await page.evaluate((r) => localStorage.setItem("duelz-practice-recent:v1", JSON.stringify(r)), ["kakuro", "freecell", "nightshift", "sudoku"]);
  await page.reload();
  await page.waitForSelector("[data-hp-recent]", { timeout: 30_000 });
  await page.waitForTimeout(800);
}

export default (): ThemeScreen[] =>
  Object.values(moments())
    .flatMap((s) => [s, { ...s, name: s.name.replace("tabs final:", "tabs final light:"), globals: { ...s.globals, ...LIGHT } }])
    .map((s) => ({ ...s, sizes: ALL_SIZES }) as ThemeScreen);
