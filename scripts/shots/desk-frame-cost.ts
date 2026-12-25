/**
 * What the framed game screen costs (24 Dec 2026; docs/desktop-layout.md "The framed game screen"): for each game, the pictures it
 * downloads and the time between frames with the CPU slowed four times, framed and on the plain arena (the check-only switch
 * `__DUELZ_DESK_FRAME__`), in the same headless Chromium. A tool, not a check: headless Chromium draws in software, so read the
 * two columns against each other, never as a real computer's frame rate.
 *
 *   ORIGIN=<harness url> bun scripts/shots/desk-frame-cost.ts <game,…> [--size=1440x900] [--seconds=4] [--json=<path>]
 */
import { existsSync, writeFileSync } from "node:fs";

import type { PuzzleType } from "../../src/lib/duel/types";
import { startSafeAreaServer } from "../safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "../theme-screens";
import { framedRound } from "./desk-frame-shots";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const games = args.filter((a) => !a.startsWith("--")).flatMap((a) => a.split(",")) as PuzzleType[];
const [w, h] = (opt("size") ?? "1440x900").split("x").map(Number) as [number, number];
const seconds = Number(opt("seconds") ?? 4);

const own = process.env["ORIGIN"] ? null : await startSafeAreaServer({ cacheDir: "node_modules/.vite-desk-frame", buildId: "desk-frame-cost" });
const origin = process.env["ORIGIN"] ?? own!.origin;
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM_PATHS.find((p) => p && existsSync(p)) });

async function measure(type: PuzzleType, framed: boolean) {
  const { context, page } = await openThemeScreen(browser, origin, { ...framedRound(type), waitMs: 3000 }, { name: "cost", w, h, desktop: true }, async (c) => {
    await c.addInitScript(() => performance.setResourceTimingBufferSize(5000));
    if (!framed) await c.addInitScript(() => ((window as unknown as { __DUELZ_DESK_FRAME__: boolean }).__DUELZ_DESK_FRAME__ = false));
  });
  const cdp = await context.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.waitForTimeout(500);
  const out = await page.evaluate(async (ms) => {
    const gaps: number[] = [];
    let last = performance.now();
    const end = last + ms;
    await new Promise<void>((done) => {
      const step = () => {
        const now = performance.now();
        gaps.push(now - last);
        last = now;
        if (now < end) requestAnimationFrame(step);
        else done();
      };
      requestAnimationFrame(step);
    });
    gaps.sort((a, b) => a - b);
    const pictures = performance.getEntriesByType("resource").filter((e) => new URL(e.name).pathname.startsWith("/desk-frame/")) as PerformanceResourceTiming[];
    return {
      framed: Boolean(document.querySelector("[data-desk-frame]")),
      mean: gaps.reduce((a, b) => a + b, 0) / gaps.length,
      p95: gaps[Math.floor(gaps.length * 0.95)]!,
      kb: pictures.reduce((sum, e) => sum + e.encodedBodySize, 0) / 1024,
      files: pictures.length,
    };
  }, seconds * 1000);
  await context.close();
  if (out.framed !== framed) throw new Error(`${type}: ${framed ? "not framed" : "framed with the switch off"}`);
  return out;
}

const rows: Record<string, unknown>[] = [];
for (const type of games) {
  // One page at a time: two would share the slowed CPU.
  const plain = await measure(type, false);
  const framed = await measure(type, true);
  rows.push({ type, kb: Math.round(framed.kb), files: framed.files, plainMean: +plain.mean.toFixed(1), framedMean: +framed.mean.toFixed(1), plainP95: +plain.p95.toFixed(1), framedP95: +framed.p95.toFixed(1), plainKb: Math.round(plain.kb) });
  console.log(JSON.stringify(rows.at(-1)));
}
if (opt("json")) writeFileSync(opt("json")!, JSON.stringify(rows, null, 1));
await browser.close();
await own?.close();
