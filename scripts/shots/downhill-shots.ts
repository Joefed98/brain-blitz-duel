/**
 * Downhill's screenshots (a tool, not a check; docs/arcade-standard/downhill.md): mounts the real Stage from
 * src/puzzles/downhill.tsx with the app's CSS (scripts/shots/downhill-harness.tsx) in headless Chromium through a Vite
 * dev server, plays it for real and saves frames at 375×667 and 390×844 (device scale 2):
 *
 *  - `downhill-<size>-play.png`: a real drag (pointer events), then the oracle's log fed tick by tick through the
 *    dev-only audit hook (src/lib/arcade/auditInput.ts, as the screenshot audit does), mid-course;
 *  - `downhill-<size>-gold.png`: the same run a moment later, at a gold flag or a gate;
 *  - `downhill-<size>-end.png`: an average bot's run to its end; `downhill-<size>-reveal.png`: that run's reveal;
 *  - `downhill-intro.png`: the intro still.
 *
 *   bun scripts/shots/downhill-shots.ts [--out=screenshots/new-games-dec-2026] [--at=9]
 */
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { downhillEncodeAndReplay, downhillOracleEvents } from "../downhill-oracle";
import { downhillBotEvents } from "../downhill-bots";
import { DOWNHILL_DEAL } from "../../src/lib/duel/downhillDeal.server";
import { startHarnessServer } from "./downhill-harness-server";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = resolve(arg("out") ?? "screenshots/new-games-dec-2026");
const AT_S = Number(arg("at") ?? 9);
mkdirSync(OUT, { recursive: true });

const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));

const { server, origin } = await startHarnessServer({ name: "downhill", entry: "scripts/shots/downhill-harness.tsx" });
console.log(`dev server ${origin}`);

const seed = DOWNHILL_DEAL[3]!;
const puzzle = { type: "downhill", seed, downhillRev: 1 };
const oracle = downhillOracleEvents(seed, "normal").events;
const avgSeed = DOWNHILL_DEAL[5]!;
const avg = downhillBotEvents(avgSeed, "normal", "average").events;
const avgRun = downhillEncodeAndReplay(avgSeed, avg, "normal");
console.log(`average run: ${avgRun.result.score} (${avgRun.result.gates} gates, ${avgRun.result.finished ? "finished" : "out of time"})`);

const { chromium } = await import("playwright");
const browser = await chromium.launch({ ...(CHROMIUM ? { executablePath: CHROMIUM } : {}), args: ["--no-proxy-server"] });
const sizes = [
  [375, 667],
  [390, 844],
] as const;

async function open(width: number, height: number, harness: Record<string, unknown>, audit?: unknown) {
  const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: false });
  const p = await ctx.newPage();
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(String(e)));
  await p.addInitScript(
    ([h, a]) => {
      (window as unknown as Record<string, unknown>)["__downhill"] = h;
      if (a) (window as unknown as Record<string, unknown>)["__DUELZ_AUDIT_INPUT__"] = { events: a };
    },
    [harness, audit ?? null] as const,
  );
  await p.goto(`${origin}/downhill.html`, { timeout: 300_000, waitUntil: "domcontentloaded" });
  await p.waitForSelector("#root *", { timeout: 180_000 });
  return { ctx, p, errors };
}

for (const [w, h] of sizes) {
  {
    const { ctx, p, errors } = await open(w, h, { mode: "stage", puzzle }, oracle.filter((e) => e.t > 40));
    await p.waitForSelector("canvas", { timeout: 60_000 });
    const box = (await p.locator("canvas").first().boundingBox())!;
    await p.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.8);
    await p.mouse.down();
    for (let i = 1; i <= 10; i++) await p.mouse.move(box.x + box.width * (0.5 + i * 0.01), box.y + box.height * 0.8, { steps: 1 });
    await p.mouse.up();
    await p.waitForTimeout(AT_S * 1000);
    await p.screenshot({ path: `${OUT}/downhill-${w}x${h}-play.png` });
    await p.waitForTimeout(3200);
    await p.screenshot({ path: `${OUT}/downhill-${w}x${h}-gold.png` });
    if (errors.length) console.log(`page errors at ${w}x${h}: ${errors.join(" | ")}`);
    await ctx.close();
  }
  {
    const { ctx, p } = await open(w, h, { mode: "stage", puzzle: { ...puzzle, seed: avgSeed } }, avg);
    await p.waitForFunction(() => Boolean((window as unknown as { __downhill: { submitted?: string } }).__downhill.submitted), undefined, { timeout: 100_000, polling: 250 });
    await p.screenshot({ path: `${OUT}/downhill-${w}x${h}-end.png` });
    const submitted = await p.evaluate(() => (window as unknown as { __downhill: { submitted?: string } }).__downhill.submitted ?? "");
    await ctx.close();
    const r = await open(w, h, { mode: "reveal", puzzle: { ...puzzle, seed: avgSeed }, answer: submitted });
    await r.p.waitForTimeout(500);
    await r.p.screenshot({ path: `${OUT}/downhill-${w}x${h}-reveal.png` });
    await r.ctx.close();
  }
}
{
  const { ctx, p } = await open(390, 560, { mode: "intro", puzzle });
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${OUT}/downhill-intro.png` });
  await ctx.close();
}
await browser.close();
await server.close();
console.log(`saved to ${OUT}`);
process.exit(0);
