/**
 * Night Shift's review pictures (Dec 2026, the first half), a tool: at 375×667 and 390×844 in headless Chromium
 * (scripts/shots/nightshift-shots-page.tsx on new-games-page.ts's Vite server, the app's CSS): the live stage at its
 * start, moments of real runs drawn by the game's own renderer (sneaking past a torch, being spotted, carrying the
 * battery, a new floor, all clear), the reveal of a run and the intro still. Writes
 * screenshots/new-games-dec-2026/nightshift-*.png.
 *
 *   bun scripts/shots/nightshift-shots.ts [--dpr=2]
 */
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { nsInit, nsStep, type NsState } from "../../src/lib/arcade/nightshift";
import { NIGHTSHIFT_DEALS } from "../../src/lib/duel/nightshiftDeal.server";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { nightshiftBotEvents, nightshiftBotRun } from "../nightshift-bots";
import { nightshiftOracleEvents } from "../nightshift-oracle";
import { newGamesPage } from "./new-games-page";

const OUT = resolve("screenshots/new-games-dec-2026");
const dpr = Number(process.argv.find((a) => a.startsWith("--dpr="))?.slice(6) ?? 2);
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));

const SEED = NIGHTSHIFT_DEALS.normal[4]!;
const oracle = nightshiftOracleEvents(SEED, "normal");
const rush = nightshiftBotEvents(SEED, "normal", "rush");

/** The first tick (after `from`) at which `when` holds for the run with `events`. */
function tickWhen(events: ArcadeInputEvent[], when: (s: NsState, prev: NsState) => boolean, from = 0): number {
  const at = new Map(events.map((e) => [e.t, e]));
  let s = nsInit(SEED, "normal");
  while (!s.ended) {
    const prev = s;
    s = nsStep(s, at.get(s.tick + 1) ?? null);
    if (s.tick > from && when(s, prev)) return s.tick;
  }
  return s.tick;
}

const moments: { name: string; events: ArcadeInputEvent[]; ticks: number; caption: string }[] = [
  { name: "moment-sneak", events: oracle, ticks: tickWhen(oracle, (s) => s.fi === 0 && s.steps >= 9), caption: "Floor 1: slipping past a guard’s torch." },
  { name: "moment-spotted", events: rush, ticks: tickWhen(rush, (s, p) => s.seen > p.seen) + 8, caption: "Walk into the light and you’re spotted: back to the start." },
  { name: "moment-battery", events: oracle, ticks: tickWhen(oracle, (s, p) => s.fi === 1 && s.battery === 1 && p.battery === 0) + 24, caption: "Floor 2: battery in hand, the exit is open." },
  { name: "moment-floor3", events: oracle, ticks: tickWhen(oracle, (s) => s.fi === 2) + 10, caption: "Floor 3: three guards on Normal." },
  { name: "moment-clear", events: oracle, ticks: tickWhen(oracle, (s) => s.ended === 1), caption: "All three floors, never seen." },
];
const answers = { oracle: nightshiftBotRun(SEED, "normal", "perfect").raw, weak: nightshiftBotRun(SEED, "normal", "weak", 1).raw };

const { origin, close } = await newGamesPage("/nightshift-shots.html", "scripts/shots/nightshift-shots-page.tsx");
mkdirSync(OUT, { recursive: true });
const { chromium } = await import("playwright");
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
const written: string[] = [];
for (const [w, h] of [[375, 667], [390, 844]] as const) {
  const shoot = async (name: string, view: string, init: Record<string, unknown>, wait: string, settleMs = 500) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: false });
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => console.log(`page error at ${w}x${h} (${name}):`, String(e)));
    await pg.addInitScript((s: unknown) => {
      (window as unknown as { __nsShots: unknown }).__nsShots = s;
    }, { seed: SEED, events: [], ticks: 0, answer: "", caption: "", ...init });
    await pg.goto(`${origin}/nightshift-shots.html?view=${view}`, { waitUntil: "load", timeout: 120_000 });
    await pg.waitForSelector(wait, { timeout: 60_000 });
    await pg.waitForTimeout(settleMs);
    const f = `${OUT}/nightshift-${name}-${w}x${h}.png`;
    await pg.screenshot({ path: f });
    written.push(f);
    await ctx.close();
  };
  await shoot("stage-start", "stage", {}, "canvas", 1500);
  for (const m of moments) await shoot(m.name, "moment", { events: m.events, ticks: m.ticks, caption: m.caption }, "canvas", 900);
  await shoot("reveal", "reveal", { answer: answers.weak }, "[data-nightshift-reveal]");
  await shoot("intro", "intro", {}, "canvas", 900);
}
await browser.close();
await close();
console.log(`wrote ${written.length} pictures:\n${written.map((f) => `  ${f}`).join("\n")}`);
process.exit(0);
