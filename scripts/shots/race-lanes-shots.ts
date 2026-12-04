/**
 * The reveal's race lanes (stage 4 PR 4.8): frames for review.
 *
 *   bun scripts/shots/race-lanes-shots.ts [--out=<dir>]
 *
 * Draws the room harness's arcade reveal (Gemstone's Room view) with 3, 6, 9 and 16 players and the puzzle reveal
 * (Box Six, 6 players) with "Who's ahead" pressed, at 390×844 and 375×667, dark, 2x, settled (lanes-<what>-<w>x<h>.png);
 * and the arcade run-in at 0.4 s and 0.9 s (lanes-run-<ms>-390x844.png), the Web Animations paused at that time.
 */
import { existsSync, mkdirSync } from "node:fs";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen } from "../theme-screens";

const args = process.argv.slice(2);
const OUT = args.find((a) => a.startsWith("--out="))?.slice(6) ?? ".shots/race-lanes";
mkdirSync(OUT, { recursive: true });

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-race-lanes", buildId: "race-lanes-shots" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
const arcade = (players: number): ThemeScreen => ({ name: `lanes ${players}`, mode: "room", plain: true, room: room("in_progress", "reveal", { arcade: true, players, revealParts: true }), waitMs: 0 });
const puzzle: ThemeScreen = { name: "lanes puzzle", mode: "room", plain: true, room: room("in_progress", "reveal", { players: 6 }), waitMs: 0 };

try {
  for (const [w, h] of [[390, 844], [375, 667]] as const) {
    for (const players of [3, 6, 9, 16]) {
      const { context, page } = await openThemeScreen(browser, server.origin, arcade(players), { name: `${w}x${h}`, w, h, scale: 2 });
      try {
        await page.waitForSelector("[data-race-lanes]", { timeout: 60_000 });
        await page.waitForTimeout(1800);
        await page.screenshot({ path: `${OUT}/lanes-arcade-${players}-${w}x${h}.png` });
        console.log(`arcade ${players} ${w}x${h}`);
      } finally {
        await context.close();
      }
    }
    const { context, page } = await openThemeScreen(browser, server.origin, puzzle, { name: `${w}x${h}`, w, h, scale: 2 });
    try {
      await page.waitForSelector("[data-race-lanes-toggle]", { timeout: 60_000 });
      await page.screenshot({ path: `${OUT}/lanes-puzzle-board-${w}x${h}.png` });
      await page.locator("[data-race-lanes-toggle]").click();
      await page.waitForTimeout(1800);
      await page.screenshot({ path: `${OUT}/lanes-puzzle-6-${w}x${h}.png` });
      console.log(`puzzle ${w}x${h}`);
    } finally {
      await context.close();
    }
  }
  // The run in, held at two moments (the animations paused at that time).
  for (const ms of [400, 900]) {
    const { context, page } = await openThemeScreen(browser, server.origin, arcade(6), { name: "390x844", w: 390, h: 844, scale: 2 });
    try {
      await page.waitForSelector("[data-race-lanes]", { timeout: 60_000 });
      await page.evaluate((t) => {
        for (const a of document.getAnimations()) {
          const el = (a.effect as KeyframeEffect | null)?.target as Element | null;
          if (el?.closest("[data-race-lanes]")) {
            a.pause();
            a.currentTime = t;
          }
        }
      }, ms);
      await page.waitForTimeout(150);
      await page.screenshot({ path: `${OUT}/lanes-run-${ms}-390x844.png` });
      console.log(`run ${ms}`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
