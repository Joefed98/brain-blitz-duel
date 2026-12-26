/**
 * Review frames of the Daily card and the radar search, as scripts/screens/daily-card-search.ts draws them.
 *
 *   bun scripts/shots/daily-card-search-shots.ts [--out=<dir>] [--sizes=390x844,375x667] [--only=<text>] [--light]
 *       [--streak=12] [--pictures]
 *
 * Writes <out>/<screen>-<size>.png and, for the share sheet, the shared picture itself (<out>/picture-<screen>.png);
 * --pictures opens the share sheet of every finished day, for its picture. Prints any text wider than its box and any "…".
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { dailyFixture } from "../daily-fixture";
import { startSafeAreaServer } from "../safe-area-server";
import areaScreens, { openShare } from "../screens/daily-card-search";
import { streakRecord } from "../screens/daily-card-search-fixture";
import { CHROMIUM_PATHS, openThemeScreen, type ThemeViewport } from "../theme-screens";

const opt = (name: string) => process.argv.slice(2).find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const out = opt("out") ?? ".shots/daily-card-search";
const only = opt("only");
const sizes: ThemeViewport[] = (opt("sizes") ?? "390x844,375x667").split(",").map((s) => {
  const m = /^(\d+)x(\d+)$/.exec(s)!;
  return { name: s, w: Number(m[1]), h: Number(m[2]), scale: Number(m[1]) > 500 ? 1 : 2, ...(Number(m[1]) >= 1024 ? { desktop: true } : {}) };
});
const light = process.argv.includes("--light");
const pictures = process.argv.includes("--pictures");
const screens = areaScreens()
  .filter((s) => (!only || s.name.includes(only)) && s.name.endsWith(", light") === light)
  .filter((s) => !pictures || /^daily card: (perfect|middling|poor|long)/.test(s.name))
  .map((s) => (pictures ? { ...s, name: `${s.name}, shared`, go: openShare } : s));
mkdirSync(out, { recursive: true });
// The signed sheets' streak.
dailyFixture().record[1] = streakRecord(Number(opt("streak") ?? 12))[1];
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-daily-card-shots", buildId: "daily-card-shots" });
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p))) });
const jobs = screens.flatMap((screen) => sizes.map((viewport) => ({ screen, viewport })));
const draw = async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const { screen, viewport } = job;
    const { context, page } = await openThemeScreen(browser, server.origin, { ...screen, sizes: [] }, viewport);
    const file = screen.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    const facts = await page.evaluate(() => ({
      cut: [...document.querySelectorAll("#root *")]
        .filter((el) => el.children.length === 0 && !el.closest(".sr-only, svg") && ((el as HTMLElement).scrollWidth > (el as HTMLElement).clientWidth + 0.5 || /…/.test(el.textContent ?? "")) && (el as HTMLElement).clientWidth > 0)
        .map((el) => el.textContent),
      tall: document.documentElement.scrollHeight,
    }));
    await page.screenshot({ path: join(out, `${file}-${viewport.name}.png`) });
    if (screen.go === openShare) {
      const data = await page.evaluate(async () => {
        const img = document.querySelector<HTMLImageElement>("[data-share-preview] img, img[data-share-preview]");
        if (!img) return null;
        const blob = await (await fetch(img.src)).blob();
        return new Promise<string>((done) => {
          const r = new FileReader();
          r.onload = () => done(String(r.result));
          r.readAsDataURL(blob);
        });
      });
      if (data) writeFileSync(join(out, `picture-${file}.png`), Buffer.from(data.split(",")[1]!, "base64"));
    }
    console.log(`${file} ${viewport.name}: ${facts.tall} px tall, cut: ${facts.cut.length ? facts.cut.join(" | ") : "none"}`);
    await context.close();
  }
};
await Promise.all([draw(), draw(), draw()]);
await browser.close();
await server.close();
process.exit(0);
