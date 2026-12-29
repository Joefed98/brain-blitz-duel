/**
 * The event feed (25 Dec 2026, direction A "the wire"; docs/event-feed.md): Home's one line, Compete's panel, the full
 * page and a row's sheet, with friends, with none, with 16-character names and with every kind of row, in dark and light
 * at every size, for theme-check and no-wrap-check after the core list (scripts/area-screens.ts finds this file).
 * EVENT_FEED_FRAMES is the review sheets' list (scripts/shots/event-feed-shots.ts): one frame a mockup.
 */
import type { Page } from "playwright";

import type { Feed } from "../../src/lib/feed/feed";
import { FIXED_NOW } from "../fixed-clock";
import { ACCOUNT_FIXTURE, ALL_SIZES, type ThemeScreen } from "../theme-screens";
import { feedFixtures } from "./event-feed-fixture";
import { TABS_FINAL_FRAMES } from "./tabs-final";

const LIGHT = { __harnessTheme: "light" };
const tap = (kind: string) => async (page: Page) => {
  await page.click(`[data-feed-row='${kind}']`);
  await page.waitForSelector("[data-feed-sheet]", { timeout: 30_000 });
  await page.waitForTimeout(700);
};

/** Home with "Turn on notifications?" already answered: on a computer that floating card's shadow falls on the page's links. */
const asked = (screen: ThemeScreen): ThemeScreen => ({
  ...screen,
  go: async (page: Page) => {
    await page.evaluate((at) => localStorage.setItem("duelz-push:v1", JSON.stringify({ declinedAt: at })), FIXED_NOW);
    await screen.go?.(page);
  },
});

export function EVENT_FEED_FRAMES(now = FIXED_NOW): Record<string, ThemeScreen> {
  const f = feedFixtures(now);
  const tabs = TABS_FINAL_FRAMES();
  const on = (screen: ThemeScreen, feed: Feed, name: string): ThemeScreen => ({ ...screen, name, globals: { ...(screen.globals ?? {}), __harnessFeed: { feed } } });
  const page = (feed: Feed | null, name: string, go?: ThemeScreen["go"]): ThemeScreen => ({ name, mode: "happening", globals: { __harnessNavAccount: ACCOUNT_FIXTURE, __harnessFeed: { feed } }, waitMs: 900, ...(go ? { go } : {}) });
  return {
    home: on(asked(tabs["home"]!), f.full, "event feed: home's line"),
    compete: on(tabs["compete"]!, f.full, "event feed: compete's panel"),
    page: page(f.full, "event feed: the page"),
    tap: page(f.full, "event feed: a challenge's sheet", tap("challenge")),
    "solo-home": on(asked(tabs["home"]!), f.solo, "event feed: home's line, no friends"),
    "solo-compete": on(tabs["compete"]!, f.solo, "event feed: compete's panel, no friends"),
    "solo-page": page(f.solo, "event feed: the page, no friends"),
    "long-home": on(asked(tabs["home"]!), f.long, "event feed: home's line, a 16-character name"),
    "long-compete": on(tabs["compete"]!, f.long, "event feed: compete's panel, 16-character names"),
    "long-page": page(f.long, "event feed: the page, 16-character names"),
  };
}

export default (): ThemeScreen[] => {
  const f = feedFixtures(FIXED_NOW);
  const frames = EVENT_FEED_FRAMES();
  const base = frames["page"]!;
  const page = (name: string, feed: Feed | null, go?: ThemeScreen["go"]): ThemeScreen => ({ ...base, name: `event feed: ${name}`, globals: { ...base.globals, __harnessFeed: { feed } }, ...(go ? { go } : {}) });
  const dark = [
    ...Object.values(frames),
    page("every kind of row", f.every),
    page("a passed-you sheet", f.every, tap("passed")),
    page("a king's sheet", f.long, tap("king")),
    page("a guest's page", f.guest),
    page("nothing yet", null),
  ];
  // Light: each screen once, with every kind of row on the page.
  const light = [frames["home"]!, frames["compete"]!, frames["tap"]!, page("every kind of row", f.every), page("nothing yet", null)].map((s) => ({ ...s, name: s.name.replace("event feed:", "event feed light:"), globals: { ...(s.globals ?? {}), ...LIGHT } }));
  return [...dark, ...light].map((s) => ({ ...s, sizes: ALL_SIZES }) as ThemeScreen);
};
