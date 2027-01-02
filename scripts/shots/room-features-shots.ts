/**
 * Photographs the screens of scripts/screens/room-features.ts at the signed sheets' sizes, for the sheets in docs/design/rooms-tv/ (a design
 * tool, not a check).
 *
 *   bun scripts/shots/room-features-shots.ts [--only=<words in the name>] [--sizes=375x667,390x844] [--out=.shots/room-features] [--light]
 *     [--origin=<a harness server already running>]
 */
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

import { startSafeAreaServer } from "../safe-area-server";
import { openThemeScreen } from "../theme-screens";
import roomFeatures from "../screens/room-features";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = arg("out") ?? ".shots/room-features";
const only = arg("only")?.split("|");
const sizes = (arg("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
mkdirSync(OUT, { recursive: true });
const running = arg("origin");
const server = running ? { origin: running, close: async () => undefined } : await startSafeAreaServer({ cacheDir: "node_modules/.vite-room-features", buildId: "shots" });
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
const screens = roomFeatures().filter((s) => !only || only.some((o) => s.name.includes(o)));
const jobs = screens.flatMap((screen) => sizes.map(([w, h]) => ({ screen, w, h })));
const run = async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const { screen, w, h } = job;
    const file = `${OUT}/${screen.name.replace("room-features: ", "").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-${w}x${h}.png`;
    const lit = process.argv.includes("--light") ? { ...screen, globals: { ...screen.globals, __harnessTheme: "light" } } : screen;
    const { context, page } = await openThemeScreen(browser, server.origin, lit, { name: "shot", w, h, scale: 2, ...(w >= 1000 ? { desktop: true } : {}) } as never).catch((e: unknown) => (console.log(file, String(e).slice(0, 300)), { context: null, page: null }));
    if (!page) continue;
    await page.screenshot({ path: file });
    console.log(file);
    await context.close();
  }
};
await Promise.all([run(), run(), run(), run()]);
await browser.close();
await server.close();
process.exit(0);
