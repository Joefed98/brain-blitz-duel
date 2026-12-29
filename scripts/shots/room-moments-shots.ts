/**
 * The signed room moments (24 Dec 2026) as the real room screen draws them, at 390x844 and 375x667.
 *
 *   bun scripts/shots/room-moments-shots.ts <out dir> [filter,…] [--reduced] [--battery] [--scale=1]
 */
import { existsSync, mkdirSync } from "node:fs";

import { startSafeAreaServer } from "../safe-area-server";
import { MOMENT_SHOTS, momentScreen } from "../screens/room-moments-fixture";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";

const args = process.argv.slice(2);
const out = args.find((a) => !a.startsWith("--"))!;
const only = args.filter((a) => !a.startsWith("--"))[1]?.split(",");
const reduced = args.includes("--reduced"), battery = args.includes("--battery");
const scale = Number(args.find((a) => a.startsWith("--scale="))?.slice(8) ?? 1);
mkdirSync(out, { recursive: true });
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-room-moments", buildId: "room-moments-shots" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });
const jobs = MOMENT_SHOTS.filter((s) => !only || only.some((o) => s.id.includes(o))).flatMap((s) => [[390, 844], [375, 667]].map(([w, h]) => ({ s, w: w!, h: h! })));
try {
  await Promise.all(
    [0, 1, 2].map(async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const { s, w, h } = job;
        const errors: string[] = [];
        try {
          const { context, page } = await openThemeScreen(browser, server.origin, momentScreen(s, "dark"), { name: `${w}x${h}`, w, h, scale, reducedMotion: reduced } as never, async (c) => {
            if (battery) await c.addInitScript(() => localStorage.setItem("duelz-battery-saver:v1", "1"));
            c.on("page", (p) => p.on("pageerror", (e) => errors.push(e.message)));
          });
          const file = `${out}/${s.id.replace(/[^a-z0-9]+/gi, "-")}-${w}x${h}.png`;
          await page.screenshot({ path: file });
          console.log(file, await page.locator("[data-moment]").first().getAttribute("data-moment"), errors.join(" | "));
          await context.close();
        } catch (e) {
          console.log("FAILED", s.id, w, String(e).slice(0, 300), errors.join(" | "));
        }
      }
    }),
  );
} finally {
  await browser.close();
  await server.close();
}
