/**
 * The results and leaderboards screens (24 Dec 2026) at the mockups' two sizes. A tool, not a check:
 *   bun scripts/shots/results-final-shots.ts <out dir> [name filter…] [--at=375x667] [--light] [--scale=2] [--reduced]
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";
import { RESULTS_FINAL } from "../screens/results-final";
import boards from "../screens/leaderboards-s7";
import categories from "../screens/leaderboards-s7-category";
import daily from "../screens/leaderboards-s7-daily";

const args = process.argv.slice(2);
const flag = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [out = "shots", ...filters] = args.filter((a) => !a.startsWith("--"));
const light = args.includes("--light");
const sizes: ThemeViewport[] = (flag("at") ?? "390x844,375x667").split(",").map((s) => {
  const [w, h] = s.split("x").map(Number) as [number, number];
  return { name: s, w, h, scale: Number(flag("scale") ?? 1), ...(w >= 1024 ? { desktop: true } : {}), ...(args.includes("--reduced") ? { reducedMotion: true } : {}) };
});
const all: ThemeScreen[] = [...RESULTS_FINAL, ...boards(), ...categories(), ...daily()]
  .filter((s) => !s.name.endsWith(", light"))
  .map((s) => (light ? { ...s, name: `${s.name}, light`, globals: { ...(s.globals ?? {}), __harnessTheme: "light" } } : s));
const screens = all.filter((s) => !filters.length || filters.some((f) => s.name.includes(f)));
mkdirSync(out, { recursive: true });
fixThemeClock();
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-results-final", buildId: "results-final-shots" });
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p))! });
try {
  const jobs = sizes.flatMap((viewport) => screens.map((screen) => ({ viewport, screen })));
  const draw = async () => {
    for (let job = jobs.shift(); job; job = jobs.shift()) {
      const { context, page } = await openThemeScreen(browser, server.origin, job.screen, job.viewport);
      const file = `${out}/${job.screen.name.replace(/[^a-z0-9]+/gi, "-")}-${job.viewport.name}.png`;
      await page.screenshot({ path: file });
      console.log(file);
      await context.close();
    }
  };
  // The first page warms the dev server, then four draw together.
  const first = draw();
  await new Promise((r) => setTimeout(r, 6_000));
  await Promise.all([first, draw(), draw(), draw()]);
} finally {
  await browser.close();
  await server.close();
}
