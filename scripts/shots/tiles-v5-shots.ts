/**
 * The v5 tiles on the Games page (stage 12 T1; a design tool, not a check): the catalogue's shelves (132 px tiles) and
 * All, every family's three-across grid (the 104 px tiles), at 375×667 and 390×844, dark and light: the first screen and the screen at the Logic family.
 *
 *   bun scripts/shots/tiles-v5-shots.ts [--out=<dir>] [--at=top,logic]      default .shots/tiles-v5-app
 *
 * `--at` lists the screens: "top" (the first screen) and any families to scroll to (logic, retro, sports, cards…).
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { chromium } from "playwright";

import { allThemeScreens } from "../area-screens";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, openThemeScreen, type ThemeViewport } from "../theme-screens";

const OUT = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? ".shots/tiles-v5-app";
const AT = (process.argv.find((a) => a.startsWith("--at="))?.slice(5) ?? "top,logic").split(",");
const SIZES: ThemeViewport[] = [
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
const WANTED: [string, string, boolean][] = [
  ["games: catalogue", "dark-shelves", false],
  ["games: catalogue", "dark-all", true],
  ["games light: catalogue", "light-shelves", false],
  ["games light: catalogue", "light-all", true],
];
mkdirSync(OUT, { recursive: true });
const screens = await allThemeScreens();
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-tiles-v5-shots", buildId: "tiles-v5-shots" });
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
try {
  for (const viewport of SIZES) {
    for (const [name, tag, all] of WANTED) {
      const screen = screens.find((s) => s.name === name)!;
      const { context, page } = await openThemeScreen(browser, server.origin, screen, { ...viewport, scale: 2 });
      try {
        // All: every family's three-across grid (the 104 px tiles on a phone).
        if (all) await page.getByRole("radio", { name: "All" }).first().click().catch(() => page.getByText("All", { exact: true }).first().click());
        await page.evaluate(() => document.fonts.ready);
        await page.waitForTimeout(800);
        // The first screen, then the screen scrolled to the Logic family (long names: Tents and Trees, Island Link).
        for (const at of AT) {
          if (at !== "top") {
            await page.locator(all ? `[data-games-group='${at}']` : `[data-games-shelf='${at}']`).evaluate((el) => el.scrollIntoView({ block: "start" }));
            await page.waitForTimeout(500);
          }
          const file = join(OUT, `games-${tag}-${at}-${viewport.name}.webp`);
          const shot = await loadImage(await page.screenshot());
          const canvas = createCanvas(shot.width, shot.height);
          canvas.getContext("2d").drawImage(shot, 0, 0);
          writeFileSync(file, await canvas.encode("webp", 84));
          console.log(file);
        }
      } finally {
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
