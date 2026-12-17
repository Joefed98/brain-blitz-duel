/**
 * Slipstream's screenshots (a tool, not a check; docs/arcade-standard/slipstream.md): mounts the real Stage from
 * src/puzzles/slipstream.tsx with the app's CSS (scripts/shots/slipstream-harness.tsx) in headless Chromium through a Vite
 * dev server, plays it for real and saves frames at 375×667 and 390×844 (device scale 2):
 *
 *  - `slipstream-<size>-play.png`: a real press of the Sprint button (pointer events), then the oracle's log fed tick by
 *    tick through the dev-only audit hook (src/lib/arcade/auditInput.ts, as the screenshot audit does), in the line;
 *  - `slipstream-<size>-move.png`: the same race later, moving up through the field;
 *  - `slipstream-<size>-end.png`: an average bot's run to its end; `slipstream-<size>-reveal.png`: that run's reveal;
 *  - `slipstream-intro.png`: the intro still.
 *
 *   bun scripts/shots/slipstream-shots.ts [--out=screenshots/new-games-dec-2026] [--at=9]
 */
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { slipstreamEncodeAndReplay, slipstreamOracleEvents } from "../slipstream-oracle";
import { slipstreamBotEvents } from "../slipstream-bots";
import { SLIPSTREAM_DEAL } from "../../src/lib/duel/slipstreamDeal.server";
import { startHarnessServer } from "./slipstream-harness-server";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = resolve(arg("out") ?? "screenshots/new-games-dec-2026");
const AT_S = Number(arg("at") ?? 9);
const MOVE_S = Number(arg("move") ?? 26);
mkdirSync(OUT, { recursive: true });

const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));

const { server, origin } = await startHarnessServer({ name: "slipstream", entry: "scripts/shots/slipstream-harness.tsx" });
console.log(`dev server ${origin}`);

const seed = SLIPSTREAM_DEAL[3]!;
const puzzle = { type: "slipstream", seed, slipstreamRev: 1 };
const oracle = slipstreamOracleEvents(seed, "normal").events;
const avgSeed = SLIPSTREAM_DEAL[5]!;
const avg = slipstreamBotEvents(avgSeed, "normal", "average").events;
const avgRun = slipstreamEncodeAndReplay(avgSeed, avg, "normal");
console.log(`average run: ${avgRun.result.score} (${avgRun.result.beaten} rivals beaten, ${avgRun.result.finished ? "finished" : "out of time"})`);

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
      (window as unknown as Record<string, unknown>)["__slipstream"] = h;
      if (a) (window as unknown as Record<string, unknown>)["__DUELZ_AUDIT_INPUT__"] = { events: a };
    },
    [harness, audit ?? null] as const,
  );
  await p.goto(`${origin}/slipstream.html`, { timeout: 300_000, waitUntil: "domcontentloaded" });
  await p.waitForSelector("#root *", { timeout: 180_000 });
  return { ctx, p, errors };
}

for (const [w, h] of sizes) {
  {
    const { ctx, p, errors } = await open(w, h, { mode: "stage", puzzle }, oracle.filter((e) => e.t > 40));
    await p.waitForSelector("[data-slipstream-sprint]", { timeout: 60_000 });
    const btn = (await p.locator("[data-slipstream-sprint]").boundingBox())!;
    await p.mouse.move(btn.x + btn.width / 2, btn.y + btn.height / 2);
    await p.mouse.down();
    await p.waitForTimeout(300);
    await p.mouse.up();
    await p.waitForTimeout(AT_S * 1000);
    await p.screenshot({ path: `${OUT}/slipstream-${w}x${h}-play.png` });
    await p.waitForTimeout((MOVE_S - AT_S) * 1000);
    await p.screenshot({ path: `${OUT}/slipstream-${w}x${h}-move.png` });
    if (errors.length) console.log(`page errors at ${w}x${h}: ${errors.join(" | ")}`);
    await ctx.close();
  }
  {
    const { ctx, p } = await open(w, h, { mode: "stage", puzzle: { ...puzzle, seed: avgSeed } }, avg);
    await p.waitForFunction(() => Boolean((window as unknown as { __slipstream: { submitted?: string } }).__slipstream.submitted), undefined, { timeout: 120_000, polling: 250 });
    await p.screenshot({ path: `${OUT}/slipstream-${w}x${h}-end.png` });
    const submitted = await p.evaluate(() => (window as unknown as { __slipstream: { submitted?: string } }).__slipstream.submitted ?? "");
    await ctx.close();
    const r = await open(w, h, { mode: "reveal", puzzle: { ...puzzle, seed: avgSeed }, answer: submitted });
    await r.p.waitForTimeout(500);
    await r.p.screenshot({ path: `${OUT}/slipstream-${w}x${h}-reveal.png` });
    await r.ctx.close();
  }
}
{
  const { ctx, p } = await open(390, 560, { mode: "intro", puzzle });
  await p.waitForTimeout(800);
  await p.screenshot({ path: `${OUT}/slipstream-intro.png` });
  await ctx.close();
}
await browser.close();
await server.close();
console.log(`saved to ${OUT}`);
process.exit(0);
