/**
 * Review frames for stage 10 PR 10.2 (3 Dec 2026): Home with each of the adaptive hero's states and today's three, as
 * the page screens draw them (scripts/screens/home-play.ts, home-s10.ts, home-s10-hero.ts), full page.
 *
 *   bun scripts/shots/home-hero-shots.ts [--out=<dir>] [--sizes=390x844,375x667] [--dpr=2]
 *
 * Writes <out>/<n>-<state>-<size>.png. Your room playing is drawn from the play-cards record a returning device keeps
 * (the screen harness has no playing room to read): the banner draws its last state until every source above the one
 * it would show has answered, so the frame is taken before rated play's wait ends.
 */
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium, type Page } from "playwright";

import { dailyFixture } from "../daily-fixture";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";
import homePlay from "../screens/home-play";
import homeS10 from "../screens/home-s10";
import homeHero from "../screens/home-s10-hero";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? ".shots/home-hero";
const dpr = Number(opt("dpr") ?? 2);
const sizes: ThemeViewport[] = (opt("sizes") ?? "390x844,375x667").split(",").map((s) => {
  const m = /^(\d+)x(\d+)$/.exec(s)!;
  return { name: s, w: Number(m[1]), h: Number(m[2]), scale: dpr };
});

const byName = (list: ThemeScreen[], name: string): ThemeScreen => {
  const found = list.find((s) => s.name === name);
  if (!found) throw new Error(`no screen named ${name}`);
  return found;
};
const dark = (s: ThemeScreen): ThemeScreen => {
  const { __harnessTheme: _theme, ...globals } = (s.globals ?? {}) as Record<string, unknown>;
  return { ...s, globals, daily: s.daily ?? (() => dailyFixture().before) };
};

/** A returning device whose banner last showed its room playing. */
async function roomRecord(page: Page) {
  await page.evaluate(() => {
    localStorage.setItem("duelz-play-cards:v1", JSON.stringify({ hero: { state: "room", code: "ZK4P", players: 5, round: 3, rounds: 6 } }));
  });
  await page.reload();
  await page.waitForSelector("[data-hp-banner='room']", { timeout: 30_000 });
  await page.waitForTimeout(600);
}

const play = homePlay();
const s10 = homeS10();
const hero = homeHero();
const frames: [string, ThemeScreen][] = [
  ["1-room-playing", { name: "room", mode: "home", daily: () => dailyFixture().before, go: roomRecord }],
  ["2-friends-challenge", dark(byName(hero, "home s10: hero, a friend's challenge waiting"))],
  ["3-live-event", dark(byName(hero, "home s10 light: hero, a live event entered"))],
  ["4-ranked-placed", byName(play, "home: an account with rated play, the pass and friends")],
  ["4b-ranked-placement", byName(play, "home: placement matches to play")],
  ["5-last-played", byName(play, "home: rated play off, last played")],
  ["6-new-here", byName(play, "home: a new guest")],
  ["7-todays-three-ticked", byName(s10, "home s10: today's three ticked, the flame lit")],
];

mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-home-hero-shots", buildId: "home-hero-shots" });
fixThemeClock();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
try {
  for (const [file, screen] of frames)
    for (const viewport of sizes) {
      const { context, page } = await openThemeScreen(browser, server.origin, { ...screen, sizes: [] }, viewport);
      const path = join(out, `${file}-${viewport.name}.png`);
      const state = await page.locator("[data-hp-banner]").first().getAttribute("data-hp-banner");
      // Any line in the banner or today's three that is cut short (its text wider than its box).
      const cut = await page.evaluate(() =>
        [...document.querySelectorAll("[data-hp-banner] *, .hp-today-card *")]
          .filter((el) => el.children.length === 0 && !el.closest(".sr-only") && (el as HTMLElement).scrollWidth > (el as HTMLElement).clientWidth + 0.5)
          .map((el) => el.textContent?.trim())
          .filter(Boolean),
      );
      await page.screenshot({ path, fullPage: true });
      console.log(`${path} (banner: ${state}; cut: ${cut.length ? cut.join(" | ") : "none"})`);
      await context.close();
    }
} finally {
  await browser.close();
  await server.close();
}
