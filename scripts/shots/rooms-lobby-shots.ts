/**
 * The rooms and lobby screens (24 Dec 2026) at the mockups' two sizes. A tool, not a check:
 *   bun scripts/shots/rooms-lobby-shots.ts <out dir> [name filter…] [--at=375x667,390x844] [--light] [--scale=2] [--reduced]
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { ROOMS_LOBBY } from "../screens/rooms-lobby";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, type ThemeScreen, type ThemeViewport } from "../theme-screens";

const args = process.argv.slice(2);
const flag = (k: string) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const [out = "shots", ...filters] = args.filter((a) => !a.startsWith("--"));
const light = args.includes("--light");
const sizes: ThemeViewport[] = (flag("at") ?? "390x844,375x667").split(",").map((s) => {
  const [w, h] = s.split("x").map(Number) as [number, number];
  return { name: s, w, h, scale: Number(flag("scale") ?? 1), ...(w >= 1024 ? { desktop: true } : {}), ...(args.includes("--reduced") ? { reducedMotion: true } : {}) };
});
const rated = (screen: string): ThemeScreen => ({ name: `match found ${screen}`, mode: "rated", plain: true, globals: { __harnessRated: { screen } }, waitMs: 2500 });
const all: ThemeScreen[] = [...ROOMS_LOBBY, rated("vs-live"), rated("vs-recorded"), rated("vs-art")].map((s) =>
  light ? { ...s, name: `${s.name}, light`, globals: { ...(s.globals ?? {}), __harnessTheme: "light" } } : s,
);
const screens = all.filter((s) => !filters.length || filters.some((f) => s.name.includes(f)));
mkdirSync(out, { recursive: true });
fixThemeClock();
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-rooms-lobby", buildId: "rooms-lobby-shots" });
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
  // The first page warms the dev server, then three draw together.
  const first = draw();
  await new Promise((r) => setTimeout(r, 6_000));
  await Promise.all([first, draw(), draw()]);
} finally {
  await browser.close();
  await server.close();
}
process.exit(0);
