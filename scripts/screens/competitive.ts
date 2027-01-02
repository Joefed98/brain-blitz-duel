/**
 * Ranked story (30 Dec 2026; docs/rated/story.md): seasons, rivals, mastery and best moments, for theme-check and
 * no-wrap-check, after the core list (scripts/area-screens.ts finds this file). Dark and light, every size.
 */
import { readFileSync } from "node:fs";

import type { Page } from "playwright";

import { ACCOUNT_FIXTURE, ALL_SIZES, type ThemeScreen } from "../theme-screens";
import { HOME_PLAY_SCREENS } from "./home-play";
import { YOU_BADGES } from "./you-fixture";

type Stored = { type: string; label: string; puzzle: unknown; answer: string; score: number };
const stored = (JSON.parse(readFileSync(new URL("../fixtures/replay-runs.json", import.meta.url), "utf8")) as { runs: Stored[] }).runs;
/** The newest stored Top Bins run at 200: the clip these pages draw. */
const kick = stored.filter((r) => r.type === "freekick" && r.score === 200).at(-1)!;
const runs = { kick: { puzzle: kick.puzzle, answer: kick.answer } };

const base = { __harnessNavAccount: ACCOUNT_FIXTURE, __harnessProfile: { badges: YOU_BADGES } };
const story = (name: string, page: string, o: { long?: boolean; waitMs?: number; go?: (page: Page) => Promise<void> } = {}): ThemeScreen => ({
  name: `ranked story: ${name}`, mode: "career", plain: true, globals: { ...base, __harnessCareer: { story: { page, runs, ...(o.long ? { long: true } : {}) } } }, waitMs: o.waitMs ?? 900, ...(o.go ? { go: o.go } : {}),
});

/** Home with each strip, on a device whose last visit had one (its place is kept from the first paint). */
const home = HOME_PLAY_SCREENS(ALL_SIZES).find((s) => s.name === "home: an account with rated play, the pass and friends")!;
const strip = (name: string, kind: string): ThemeScreen => ({
  ...home,
  name: `ranked story: Home, ${name}`,
  globals: { ...(home.globals ?? {}), __harnessHomeStory: kind },
  go: async (page) => {
    await page.evaluate(() => {
      const key = "duelz-play-cards:v1";
      localStorage.setItem(key, JSON.stringify({ ...(JSON.parse(localStorage.getItem(key) ?? "null") ?? {}), story: true }));
      // The notifications ask is answered already: it floats over the page and has its own screens.
      localStorage.setItem("duelz-push:v1", JSON.stringify({ pending: null, declinedAt: Date.now() }));
    });
    await page.reload();
    await page.waitForSelector("[data-story-strip]", { timeout: 30_000 });
    await page.waitForTimeout(800);
  },
});

const DARK: ThemeScreen[] = [
  strip("a rival who is a friend, online", "rival"),
  strip("a rival online", "rival-met"),
  strip("the season’s final week", "season"),
  strip("a step from a star", "star"),
  strip("the moment of the week", "moment"),
  story("the season so far", "season"),
  story("a season in placement", "placing"),
  ...[1, 2, 3, 4, 5].map((n) => story(`a finished season, page ${n}`, `story-${n}`)),
  story("a finished season’s card", "finish"),
  ...(["spark", "charge", "surge", "storm", "lightning", "top500"] as const).map((t) => story(`a finish in ${t}`, `finish-${t}`)),
  story("past seasons", "past"),
  story("before a rival match", "before"),
  story("before a rival match, 16-character names", "before", { long: true }),
  story("after a rival match", "rival"),
  story("after a rival match, 16-character names", "rival", { long: true }),
  story("career, Overview", "overview"),
  story("career, Games", "games"),
  story("career, Games under 100 players", "games-few"),
  story("career, Rivals", "rivals"),
  story("career, Rivals, 16-character names", "rivals", { long: true }),
  story("a game", "game"),
  story("a game under 100 players", "game-few"),
  story("a game with no friends in it", "game-alone"),
  story("a game that left Ranked", "game-left"),
  story("a game not started", "game-new"),
  story("a game mastered", "game-master"),
  story("match report", "report"),
  story("match report, 16-character names", "report", { long: true }),
  story("a clip", "clip", { waitMs: 3500 }),
  story("a result card", "card"),
  story("the collection", "album"),
  story("the collection, empty", "album-none"),
  story("a shared clip", "shared", { waitMs: 3500 }),
  story("a shared clip with the opponent named", "shared-named", { waitMs: 3500 }),
];

export default (): ThemeScreen[] => [
  ...DARK.map((s) => ({ ...s, sizes: ALL_SIZES })),
  ...DARK.map((s) => ({ ...s, name: `${s.name}, light`, globals: { ...(s.globals ?? {}), __harnessTheme: "light" }, sizes: ALL_SIZES })),
];
