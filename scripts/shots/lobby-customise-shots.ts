/**
 * Review screenshots for two layout fixes (28 Nov 2026): the lobby's room code beside Copy link and Share, and
 * Customise's Save bar (the avatar tab), through the theme screens' harness: at each size the lobby, Customise on open,
 * after one change (the Save bar showing), mid-scroll and at the page's end; and at 375×667 one shot taken as S5's
 * scripts/shots/identity-shots.ts takes it (full page, scale 2, at load).
 *
 *   bun scripts/shots/lobby-customise-shots.ts --out=<dir> [--tag=before|after]
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, VIEWPORTS, fixThemeClock, openThemeScreen, room, type ThemeScreen } from "../theme-screens";
import { allThemeScreens } from "../area-screens";

const OUT = process.argv.find((a) => a.startsWith("--out="))?.slice(6) ?? ".shots/lobby-customise";
const TAG = process.argv.find((a) => a.startsWith("--tag="))?.slice(6) ?? "after";
mkdirSync(OUT, { recursive: true });
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) throw new Error("no Chromium");

const all = await allThemeScreens();
const customise = all.find((s) => s.name === "profile page: customise, avatar");
if (!customise) throw new Error("no customise screen");
const lobby: ThemeScreen = { name: "lobby, host", mode: "room", room: room("waiting", "starting", { players: 3 }) };
const sizes = [VIEWPORTS[1]!, { name: "390x844", w: 390, h: 844 }, VIEWPORTS[0]!];

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-lobby-customise-shots", buildId: "lobby-customise-shots" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
try {
  for (const viewport of sizes) {
    const size = viewport.app ? "414x896-app" : `${viewport.w}x${viewport.h}`;
    {
      const { context, page } = await openThemeScreen(browser, server.origin, lobby, viewport);
      try {
        writeFileSync(`${OUT}/lobby-${size}-${TAG}.png`, await page.screenshot());
      } finally {
        await context.close();
      }
    }
    {
      const { context, page } = await openThemeScreen(browser, server.origin, customise, viewport);
      try {
        await page.waitForTimeout(customise.waitMs ?? 400);
        writeFileSync(`${OUT}/customise-open-${size}-${TAG}.png`, await page.screenshot());
        // One change (an avatar picked without scrolling the page); the Save bar arrives where it is.
        await page.evaluate(() => {
          const b = Array.from(document.querySelectorAll<HTMLButtonElement>(".cz-page button")).find((x) => (x.textContent ?? "").includes("Gemstone"));
          b?.click();
        });
        await page.waitForTimeout(500);
        writeFileSync(`${OUT}/customise-changed-${size}-${TAG}.png`, await page.screenshot());
        await page.evaluate(() => window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2));
        await page.waitForTimeout(300);
        writeFileSync(`${OUT}/customise-mid-${size}-${TAG}.png`, await page.screenshot());
        await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
        await page.waitForTimeout(300);
        writeFileSync(`${OUT}/customise-end-${size}-${TAG}.png`, await page.screenshot());
      } finally {
        await context.close();
      }
    }
  }
  // As S5's scripts/shots/identity-shots.ts takes it: 375×667 at scale 2, the screen's wait, one full-page capture.
  const phone = { name: "375x667", w: 375, h: 667, scale: 2 };
  const { context, page } = await openThemeScreen(browser, server.origin, customise, phone);
  try {
    await page.waitForTimeout(customise.waitMs ?? 400);
    await page.screenshot({ path: `${OUT}/customise-fullpage-375x667-s5-${TAG}.png`, fullPage: true });
  } finally {
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}
console.log(`saved to ${OUT}`);
