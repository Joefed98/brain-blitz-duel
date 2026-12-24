/**
 * Accessibility audit of the app's screens (24 Dec 2026; a tool, not a check; docs/audit-dec24/accessibility.md): every screen
 * theme-check and no-wrap-check draw, with Reduce Motion on, with Battery saver on as well, and with larger text.
 *
 *   bun scripts/shots/a11y-screens.ts [name filter…] [--modes=rm,saver,text] [--sizes=375x667,390x844] [--out=.shots/a11y-screens]
 *       [--shard=k/n] [--workers=4] [--url=<a running harness server>]
 *
 * Writes <out>/<screen>-<w>x<h>-<mode>.jpg and one JSON a draw in <out>/runs/.
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { chromium } from "playwright";

import { BATTERY_SAVER_KEY } from "../../src/lib/battery";
import { allThemeScreens } from "../area-screens";
import { startSafeAreaServer } from "../safe-area-server";
import { fixThemeClock, openThemeScreen, type ThemeScreen } from "../theme-screens";
import { changed, contrast, measureDom, moving, pixels } from "./a11y-lib";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = opt("out") ?? ".shots/a11y-screens";
const MODES = (opt("modes") ?? "rm,saver").split(",");
const SIZES = (opt("sizes") ?? "375x667,390x844").split(",");
const only = args.filter((a) => !a.startsWith("--"));
if (MODES.includes("text") && MODES.length > 1) throw new Error("run --modes=text on its own: the text size is the browser's own setting");
mkdirSync(join(OUT, "runs"), { recursive: true });
fixThemeClock();

const slug = (s: string) => s.replace(/[^a-z0-9]+/gi, "-").toLowerCase().slice(0, 90);
const seenNames = new Set<string>();
let screens = (await allThemeScreens()).filter((s) => !seenNames.has(s.name) && seenNames.add(s.name)).filter((s) => !only.length || only.some((o) => s.name.includes(o)));
const shard = opt("shard")?.split("/").map(Number);
if (shard) screens = screens.filter((_, i) => i % shard[1]! === shard[0]! - 1);
if (args.includes("--list")) {
  console.log(screens.map((s) => s.name).join("\n"));
  process.exit(0);
}
const server = opt("url") ? null : await startSafeAreaServer({ cacheDir: opt("cache") ?? "node_modules/.vite-a11y", buildId: "a11y" });
const origin = opt("url") ?? server!.origin;
const browser = await chromium.launch({
  executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium",
  args: MODES.includes("text") ? ["--blink-settings=defaultFontSize=21,defaultFixedFontSize=17"] : [],
});
const jobs = screens.flatMap((screen) => MODES.flatMap((mode) => SIZES.map((size) => ({ screen, mode, size })))).filter((j) => args.includes("--again") || !existsSync(join(OUT, "runs", `${slug(j.screen.name)}-${j.size}-${j.mode}.json`)));
console.log(`${jobs.length} draws of ${screens.length} screens`);

async function draw(screen: ThemeScreen, mode: string, size: string): Promise<Record<string, unknown>> {
  const [w, h] = size.split("x").map(Number) as [number, number];
  const { context, page } = await openThemeScreen(browser, origin, screen, { name: size, w, h, reducedMotion: mode !== "text" }, async (c) => {
    if (mode === "saver") await c.addInitScript((key) => localStorage.setItem(key, "1"), BATTERY_SAVER_KEY);
  });
  try {
    const first = await pixels(await page.screenshot());
    const running = (await moving(page)).slice(0, 20);
    await page.waitForTimeout(700);
    const second = await pixels(await page.screenshot());
    await page.waitForTimeout(700);
    await page.screenshot({ path: join(OUT, `${slug(screen.name)}-${size}-${mode}.jpg`), type: "jpeg", quality: 80 });
    const third = await pixels(await page.screenshot());
    // The rest of a long page is measured too.
    const long = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const dom = [await page.evaluate(measureDom)];
    const faint = mode === "rm" ? await contrast(page) : [];
    for (let y = h - 120; y < long + h - 120 && dom.length < 6; y += h - 120) {
      await page.evaluate((to) => window.scrollTo(0, to), y);
      await page.waitForTimeout(120);
      dom.push(await page.evaluate(measureDom));
      if (mode === "rm") faint.push(...(await contrast(page)));
    }
    return { screen: screen.name, size, mode, moving: running, steps: [changed(first, second), changed(second, third)], dom, faint };
  } finally {
    await context.close();
  }
}

const began = Date.now();
let done = 0;
await Promise.all(
  Array.from({ length: Number(opt("workers") ?? 4) }, async () => {
    for (let j = jobs.shift(); j; j = jobs.shift()) {
      const { screen, mode, size } = j;
      const limit = new Promise<Record<string, unknown>>((r) => setTimeout(() => r({ screen: screen.name, size, mode, note: "tool time-out (120 s)" }), 120_000));
      const result = await Promise.race([draw(screen, mode, size).catch((e) => ({ screen: screen.name, size, mode, note: String((e as Error).message ?? e).split("\n").slice(0, 3).join(" ") })), limit]);
      writeFileSync(join(OUT, "runs", `${slug(screen.name)}-${size}-${mode}.json`), JSON.stringify(result));
      if (++done % 20 === 0 || (result as { note?: string }).note) console.log(`${Math.round((Date.now() - began) / 1000)}s ${done} ${screen.name} ${size} ${mode} ${(result as { note?: string }).note ?? ""}`);
    }
  }),
);
await browser.close();
process.exit(0);
