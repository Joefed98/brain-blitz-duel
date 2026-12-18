/**
 * TODAY for the Joulz games gallery (docs/mockups/joulz-games-gallery/circuit/): Circuit Duel's real Stage and Reveal
 * (circuitRev 1, Normal, deal CIRCUIT_DEALS.normal[11]) captured at the moments the mockups redraw, at 375 × 667 and
 * 390 × 844 (device pixel ratio 2), through scripts/shots/circuit-harness.tsx as scripts/shots/circuit-shots.ts does.
 * The great bot's run (no burn-outs, overdrive held from tick 157 to 425) gives overdrive (5 s), live play (tick about 2,420) and the buzzer
 * (WIN); the average bot's run gives the first burn-out (tick 858) and the last (tick 1526, LOSS). Moments are taken
 * by the wall clock after the mount (60 ticks a second), so a frame can be a few ticks either side. Not a check.
 *
 * Overdrive: the stage sends the OVERDRIVE bar's own state every tick (discreteTick), so a bot's overdrive events in the
 * dev audit log would be undone at once. Here the log carries the bot's turns only, and its overdrive presses and lifts
 * are made on the bar's real touch area (data-game-controls="overdrive") one tick before the bot's, counted by the
 * stage's one read of the audit log a tick; the stage then records them on the bot's own ticks, so the run on screen is
 * the run the server scores.
 *
 *   bun scripts/joulz-gallery/circuit-today.ts [--out=<dir>] [--url=<origin>]
 */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { CIRCUIT_DEALS } from "../../src/lib/duel/circuitDeal.server";
import { circuitBotEvents } from "../circuit-bots";
import { circuitRunThroughServer } from "../circuit-oracle";

const args = process.argv.slice(2);
const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const OUT = opt("out") ?? "docs/mockups/joulz-games-gallery/circuit/today";
const PORT = 5198;
mkdirSync(OUT, { recursive: true });

async function startServer(): Promise<{ origin: string; proc: ChildProcess | null }> {
  const url = opt("url");
  if (url) return { origin: url.replace(/\/$/, ""), proc: null };
  const proc = spawn("npx", ["vite", "dev", "--port", String(PORT), "--host", "127.0.0.1", "--strictPort"], {
    stdio: "ignore",
    detached: true,
    env: { ...process.env, NODE_OPTIONS: `${process.env["NODE_OPTIONS"] ?? ""} --max-old-space-size=5120`.trim() },
  });
  const origin = `http://127.0.0.1:${PORT}`;
  for (let i = 0; i < 180; i++) {
    try {
      if ((await fetch(`${origin}/`)).ok) return { origin, proc };
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("dev server did not start");
}

const seed = CIRCUIT_DEALS.normal[11]!;
const puzzle = { type: "circuit", seed, circuitRev: 1 };
const great = circuitBotEvents(seed, "normal", "great");
const greatRun = circuitRunThroughServer(seed, great, "normal");
const average = circuitBotEvents(seed, "normal", "average");
const averageRun = circuitRunThroughServer(seed, average, "normal");
console.log(`seed ${seed}: great ${greatRun.result.score}, average ${averageRun.result.score} (${averageRun.result.burns} burn-outs)`);

/** [name, seconds after the mount] for each run, in order. */
const GREAT: [string, number][] = [["overdrive", 5.0], ["live", 40.4], ["win", 76.0]];
const AVERAGE: [string, number][] = [["burnout", 14.6], ["loss", 25.8]];

const { origin, proc } = await startServer();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
try {
  for (const [w, h] of [[375, 667], [390, 844]] as const) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${origin}/`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(4000);
    const mount = async (what: string, events: readonly { t: number; k: number; a: number }[], answer = "") => {
      await page.evaluate((ev) => {
        const turns = ev.filter((e) => e.k !== 2);
        const od = new Map(ev.filter((e) => e.k === 2).map((e) => [e.t - 1, e.a]));
        Element.prototype.setPointerCapture = () => {};
        let reads = 0;
        Object.defineProperty(window, "__DUELZ_AUDIT_INPUT__", {
          configurable: true,
          get() {
            reads++;
            const a = od.get(reads);
            if (a !== undefined) {
              const bar = document.querySelector('[data-game-controls="overdrive"]');
              bar?.dispatchEvent(new PointerEvent(a ? "pointerdown" : "pointerup", { bubbles: true, pointerId: 1 }));
            }
            return { events: turns };
          },
        });
      }, events);
      await page.evaluate(
        async ({ what, puzzle, w, h, answer }) => {
          const m = (await import(/* @vite-ignore */ "/scripts/shots/circuit-harness.tsx")) as { mountCircuit: (a: string, p: unknown, w: number, h: number, ans: string) => void };
          m.mountCircuit(what, puzzle, w, h, answer);
        },
        { what, puzzle, w, h, answer },
      );
      return Date.now();
    };
    for (const [events, moments] of [[great, GREAT], [average, AVERAGE]] as const) {
      const t0 = await mount("stage", events);
      for (const [name, at] of moments) {
        const wait = t0 + at * 1000 - Date.now();
        if (wait > 0) await page.waitForTimeout(wait);
        await page.screenshot({ path: `${OUT}/today-${name}-${w}.png` });
        console.log(`${w}: ${name} at ${((Date.now() - t0) / 1000).toFixed(2)} s`);
      }
    }
    await mount("reveal", [], greatRun.raw);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/today-reveal-${w}.png` });
    await mount("reveal", [], averageRun.raw);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/today-reveal-loss-${w}.png` });
    console.log(`${w}×${h}: done${errors.length ? `; page errors: ${errors.join(" | ")}` : ""}`);
    await page.close();
  }
} finally {
  await browser.close();
  if (proc?.pid) process.kill(-proc.pid);
}
