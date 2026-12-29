/**
 * Review frames of the Squad page (27 Dec 2026), as scripts/screens/squad.ts draws them.
 *
 *   bun scripts/shots/squad-shots.ts [--out=<dir>] [--sizes=390x844,375x667] [--dpr=2] [--only=<text>] [--dark]
 *
 * Writes <out>/<screen>-<size>.png (the screen as it opens) and, for a page taller than it, <screen>-whole-<size>.png.
 * Prints any text wider than its box and any "…".
 */
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeViewport } from "../theme-screens";
import squadScreens from "../screens/squad";

const opt = (name: string) => process.argv.slice(2).find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? ".shots/squad";
const only = opt("only");
const sizes: ThemeViewport[] = (opt("sizes") ?? "390x844,375x667").split(",").map((s) => {
  const m = /^(\d+)x(\d+)$/.exec(s)!;
  return { name: s, w: Number(m[1]), h: Number(m[2]), scale: Number(opt("dpr") ?? 2) };
});
const screens = squadScreens().filter((s) => (!only || s.name.includes(only)) && !(process.argv.includes("--dark") && s.name.endsWith(", light")));
mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-squad-shots", buildId: "squad-shots" });
fixThemeClock();
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
const jobs = screens.flatMap((screen) => sizes.map((viewport) => ({ screen, viewport })));
const draw = async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const { screen, viewport } = job;
    const { context, page } = await openThemeScreen(browser, server.origin, { ...screen, sizes: [] }, viewport);
    const file = screen.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    const cut = await page.evaluate(() =>
      [...document.querySelectorAll(".sq-page *")]
        .filter((el) => el.children.length === 0 && el.textContent?.trim() && !el.closest(".sr-only, svg") && ((el as HTMLElement).scrollWidth > (el as HTMLElement).clientWidth + 0.5 || /…/.test(el.textContent ?? "")))
        .map((el) => el.textContent),
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(out, `${file}-${viewport.name}.png`) });
    if ((await page.evaluate(() => document.documentElement.scrollHeight)) > viewport.h + 1) await page.screenshot({ path: join(out, `${file}-whole-${viewport.name}.png`), fullPage: true });
    console.log(`${file} ${viewport.name} (cut: ${cut.length ? cut.join(" | ") : "none"})`);
    await context.close();
  }
};
await Promise.all([draw(), draw(), draw()]);
await browser.close();
await server.close();
process.exit(0);
