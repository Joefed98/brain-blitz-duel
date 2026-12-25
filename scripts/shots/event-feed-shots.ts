/**
 * Review frames for the event feed (25 Dec 2026; docs/event-feed.md): each of scripts/screens/event-feed.ts's frames, the
 * first view and the whole page, at 390x844 and 375x667.
 *
 *   bun scripts/shots/event-feed-shots.ts [frame ...] [--out=<dir>] [--sizes=390x844,375x667] [--light] [--dpr=2]
 *
 * Writes <out>/<frame>-<width>.png and -full.png and prints any text cut short.
 */
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { EVENT_FEED_FRAMES } from "../screens/event-feed";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const only = args.filter((a) => !a.startsWith("--"));
const out = opt("out") ?? ".shots/event-feed";
const dpr = Number(opt("dpr") ?? 2);
const light = args.includes("--light");
const sizes: ThemeViewport[] = (opt("sizes") ?? "390x844,375x667").split(",").map((s) => {
  const [w, h] = s.split("x").map(Number) as [number, number];
  return { name: s, w, h, scale: dpr };
});

mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-event-feed-shots", buildId: "event-feed-shots" });
fixThemeClock();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
const frames = Object.entries(EVENT_FEED_FRAMES()).filter(([name]) => !only.length || only.includes(name));

async function draw(name: string, viewport: ThemeViewport) {
  // Made as it is drawn, so "2 min ago" stays 2 minutes however long the run takes.
  const base = EVENT_FEED_FRAMES(Date.now())[name]!;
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
  const jobs = frames.flatMap(([name]) => sizes.map((v) => () => draw(name, v)));
  // The first draw warms the dev server's cache; the rest go three at a time.
  await jobs.shift()?.();
  await Promise.all(Array.from({ length: 3 }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j(); }));
} finally {
  await browser.close();
  await server.close();
}
