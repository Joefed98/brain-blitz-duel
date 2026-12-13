/**
 * Review pictures of Circuit Duel (circuitRev 1; docs/arcade-standard/circuit.md): its real Stage on a Normal deal seed,
 * played for a few seconds by the great bot's log (computed here, handed to the page as the dev audit's input, so the
 * stage records it as taps), then its reveal of the same run and of the average bot's run (burn-outs), at 375 × 667 and 390 × 844 (device pixel ratio 2), plus
 * the intro example. Not a check.
 *
 *   bun scripts/shots/circuit-shots.ts [--out=screenshots/joulz-games-dec-2026] [--url=<origin>] [--seconds=9]
 */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { CIRCUIT_DEALS } from "../../src/lib/duel/circuitDeal.server";
import { circuitBotEvents } from "../circuit-bots";
import { circuitRunThroughServer } from "../circuit-oracle";

const args = process.argv.slice(2);
const opt = (n: string) => args.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const OUT = opt("out") ?? "screenshots/joulz-games-dec-2026";
const SECONDS = Number(opt("seconds") ?? 9);
const PORT = 5197;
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
  for (let i = 0; i < 120; i++) {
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
const events = circuitBotEvents(seed, "normal", "great");
const { raw, result } = circuitRunThroughServer(seed, events, "normal");
console.log(`seed ${seed}: the great bot's run scores ${result.score} (${events.length} inputs)`);
// A second reveal: the average bot's run on the same deal, so the picture shows burn-outs and loops too.
const burnRun = circuitRunThroughServer(seed, circuitBotEvents(seed, "normal", "average"), "normal");
console.log(`seed ${seed}: the average bot's run scores ${burnRun.result.score} (${burnRun.result.burns} burn-outs, ${burnRun.result.loops} loops)`);

const { origin, proc } = await startServer();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: process.env["PLAYWRIGHT_CHROMIUM"] ?? "/opt/pw-browsers/chromium" });
try {
  for (const [w, h] of [[375, 667], [390, 844]] as const) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto(`${origin}/`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(3000);
    await page.evaluate((ev) => {
      (window as unknown as { __DUELZ_AUDIT_INPUT__: unknown }).__DUELZ_AUDIT_INPUT__ = { events: ev };
    }, events);
    const mount = async (what: string, answer = "") =>
      page.evaluate(
        async ({ what, puzzle, w, h, answer }) => {
          const m = (await import(/* @vite-ignore */ "/scripts/shots/circuit-harness.tsx")) as { mountCircuit: (a: string, p: unknown, w: number, h: number, ans: string) => void };
          m.mountCircuit(what, puzzle, w, h, answer);
        },
        { what, puzzle, w, h, answer },
      );
    await mount("stage");
    await page.waitForTimeout(SECONDS * 1000);
    await page.screenshot({ path: `${OUT}/circuit-${w}x${h}.png` });
    await mount("reveal", raw);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/circuit-${w}x${h}-reveal.png` });
    await mount("reveal", burnRun.raw);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${OUT}/circuit-${w}x${h}-reveal-burns.png` });
    await mount("intro");
    await page.waitForTimeout(2000);
    await page.screenshot({ path: `${OUT}/circuit-${w}x${h}-intro.png` });
    console.log(`${w}×${h}: done${errors.length ? `; page errors: ${errors.join(" | ")}` : ""}`);
    await page.close();
  }
} finally {
  await browser.close();
  if (proc?.pid) process.kill(-proc.pid);
}
