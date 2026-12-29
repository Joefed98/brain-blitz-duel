/**
 * Review sheets for the tab pages' Final look (24 Dec 2026; docs/design/platform-round-one/final/ on
 * codex/platform-final-dec23): each tab as the app draws it, beside its Final mockup, at 390x844 and 375x667, the first
 * view and the whole page.
 *
 *   bun scripts/shots/tabs-final-shots.ts [home games compete shop you guest return invite] [--out=<dir>]
 *     [--mock=<dir holding the mockups' screens/>] [--sizes=390x844,375x667] [--light] [--dpr=2]
 *
 * Writes <out>/<tab>-<size>.png (first view) and <out>/<tab>-<size>-full.png, and prints any text cut short.
 * `python3 -I scripts/shots/tabs-final-sheet.py <out> <mock> <sheets>` puts them beside the mockups.
 */
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { TABS_FINAL_FRAMES } from "../screens/tabs-final";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const only = args.filter((a) => !a.startsWith("--"));
const out = opt("out") ?? ".shots/tabs";
const dpr = Number(opt("dpr") ?? 2);
const light = args.includes("--light");
const sizes: ThemeViewport[] = (opt("sizes") ?? "390x844,375x667").split(",").map((s) => {
  const [w, h] = s.split("x").map(Number) as [number, number];
  return { name: s, w, h, scale: dpr };
});

mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-tabs-final-shots", buildId: "tabs-final-shots" });
fixThemeClock();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
const frames = Object.entries(TABS_FINAL_FRAMES()).filter(([name]) => !only.length || only.includes(name));

async function draw(name: string, base: ThemeScreen, viewport: ThemeViewport) {
  const screen: ThemeScreen = light ? { ...base, globals: { ...(base.globals ?? {}), __harnessTheme: "light" } } : base;
  const { context, page } = await openThemeScreen(browser, server.origin, { ...screen, sizes: [] }, { ...viewport, reducedMotion: true } as ThemeViewport);
  const file = join(out, `${name}-${viewport.w}${light ? "-light" : ""}`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${file}.png` });
  const cut = await page.evaluate(() =>
    [...document.querySelectorAll("[data-shell-column] *, main *")]
      .filter((el) => {
        const e = el as HTMLElement;
        const cs = getComputedStyle(e);
        return e.children.length === 0 && e.textContent?.trim() && !e.closest(".sr-only") && cs.overflowX !== "visible" && e.scrollWidth > e.clientWidth + 1;
      })
      .map((el) => el.textContent!.trim().slice(0, 40)),
  );
  // The whole page: the window as tall as the page, so the tab bar sits once at its foot.
  const tall = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: viewport.w, height: Math.max(tall, viewport.h) });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${file}-full.png` });
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  console.log(`${file}.png  page ${tall}px${wide > 0 ? `  SIDEWAYS ${wide}px` : ""}${cut.length ? `  cut: ${[...new Set(cut)].join(" | ")}` : ""}`);
  await context.close();
}
try {
  const jobs = frames.flatMap(([name, screen]) => sizes.map((v) => () => draw(name, screen, v)));
  // The first draw warms the dev server's cache; the rest go three at a time.
  await jobs.shift()?.();
  await Promise.all(Array.from({ length: 3 }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j(); }));
} finally {
  await browser.close();
  await server.close();
}
