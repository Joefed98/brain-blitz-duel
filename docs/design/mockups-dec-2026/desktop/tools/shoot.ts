/**
 * Desktop mockups, Dec 2026: photographs of the app as it is, through the safe-area harness (real routes, network stubbed).
 *   bun docs/design/mockups-dec-2026/desktop/tools/shoot.ts <out dir> <WxH,…> <job…>
 * A job is `round:<type>` (a live room round, 16 players), `round2:<type>` (2 players), or a harness screen's exact name.
 */
import { existsSync, mkdirSync } from "node:fs";
import { startSafeAreaServer } from "../../../../../scripts/safe-area-server";
import {
  CHROMIUM_PATHS,
  fixThemeClock,
  openThemeScreen,
  room,
  type ThemeScreen,
  type ThemeViewport,
} from "../../../../../scripts/theme-screens";
import { allThemeScreens } from "../../../../../scripts/area-screens";
import { puzzleInfo } from "../../../../../src/lib/duel/catalogue";

const [out, sizes, ...jobs] = process.argv.slice(2) as [string, string, ...string[]];
mkdirSync(out, { recursive: true });
const arcade = (t: string) =>
  String(puzzleInfo(t as never).category)
    .toLowerCase()
    .includes("arcade");
const wait = Number(process.env.WAIT ?? 6000);
const views: ThemeViewport[] = sizes.split(",").map((s) => {
  const [w, h] = s.split("x").map(Number) as [number, number];
  return { name: s, w, h, desktop: true };
});
const all = await allThemeScreens();
const screens: ThemeScreen[] = jobs.map((j) => {
  const m = /^(round2?|intro|reveal):(.+)$/.exec(j);
  if (!m) {
    const s = all.find((x) => x.name === j);
    if (!s) throw new Error(`no screen "${j}"`);
    return s;
  }
  const [, kind, type] = m as unknown as [string, string, string];
  const players = kind === "round2" ? 2 : 10;
  const phase = kind === "intro" ? "intro" : kind === "reveal" ? "reveal" : "puzzle";
  return {
    name: j.replace(":", "-"),
    mode: "room",
    room: room(
      "in_progress",
      phase as never,
      arcade(type)
        ? { players, arcade: true, arcadeType: type, rounds: 3 }
        : ({ players, rounds: 3, puzzleType: type } as never),
    ),
    waitMs: wait,
    plain: true,
  } as ThemeScreen;
});
const server = await startSafeAreaServer({
  cacheDir: process.env.VITE_CACHE ?? "node_modules/.vite-desktop-layout",
  buildId: "desktop-mockups",
});
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({
  executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)),
});
const queue = screens.flatMap((screen) => views.map((v) => ({ screen, v })));
async function worker() {
  for (let job = queue.shift(); job; job = queue.shift()) {
    const { screen, v } = job;
    const file = `${out}/${screen.name.replace(/[^a-z0-9]+/gi, "-").replace(/-+$/, "")}-${v.w}x${v.h}.png`;
    try {
      const { context, page } = await openThemeScreen(browser, server.origin, screen, v);
      await page.screenshot({ path: file });
      console.log(file);
      await context.close();
    } catch (e) {
      console.log(`FAILED ${file}: ${String(e).slice(0, 300)}`);
    }
  }
}
await Promise.all(Array.from({ length: Number(process.env.JOBS ?? 3) }, worker));
await browser.close();
await server.close();
process.exit(0);
