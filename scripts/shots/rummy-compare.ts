/**
 * Rummy Rush's build beside its signed gallery (Dec 2026, the second half), a tool, not a check: the registered game in
 * the real practice route at 375×667 and 390×844, one round per level on Playwright's fake clock. The round is played by
 * the dev audit hook (window.__DUELZ_AUDIT_INPUT__, src/lib/arcade/auditInput.ts: the stage applies the log tick by
 * tick as a player's taps), a witness line spaced a second a tap. Frames: play (a few turns in), one away (the last turn
 * before going out), drawn (a card lifted), RUMMY! and RUN BANKED, the reveal; then a second round stopped short of out
 * for the buzzer, its RUN BANKED and its reveal. Writes .shots/rummy-compare/<frame>-<level>-<w>x<h>.png and, with the
 * gallery's PNGs, a side-by-side sheet per size (sheet-<w>x<h>.png).
 *
 *   bun scripts/shots/rummy-compare.ts [--url=<origin>] [--levels=easy,normal,hard,expert] [--dpr=1]
 */
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Browser, Page } from "playwright";

import { RUMMY_DEALS } from "../../src/lib/arcade/cards/rummyDeals.data";
import { RUMMY_FROM_STOCK, RUMMY_INPUT_DISCARD, RUMMY_INPUT_DRAW, rummyGameAt, rummyStateLevel } from "../../src/lib/arcade/cards/rummy";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { practiceGameUrl } from "../practice-side-lib";
import { rummySolutionFor } from "../rummy-kits";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = resolve(".shots/rummy-compare");
const DPR = Number(arg("dpr") ?? 1);
const LEVELS = (arg("levels") ?? "easy,normal,hard,expert").split(",");
const SIZES = ((arg("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]));
const PORT = 5193;
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
const GAP = 90;
const START = 90;

function serverFnName(url: string): string {
  const id = url.split("/_serverFn/")[1]?.split("?")[0] ?? "";
  try {
    return Buffer.from(decodeURIComponent(id), "base64").toString("utf8");
  } catch {
    return id;
  }
}

/** The witness line for this seed and level, a tap a second from tick START; `turns` stops it short. */
function witnessEvents(seed: number, level: string, turns?: number): { events: ArcadeInputEvent[]; outTick: number; turns: number } {
  const state = rummyGameAt(level).init(seed);
  const lv = rummyStateLevel(state);
  const sol = rummySolutionFor(RUMMY_DEALS[state.deal]![0]);
  const line = (lv.discardDraw ? sol.withDiscard : sol.stockOnly)!;
  const events: ArcadeInputEvent[] = [];
  let t = START;
  const n = Math.min(line.length, turns ?? line.length);
  for (let i = 0; i < n; i++) {
    events.push({ t, k: RUMMY_INPUT_DRAW, a: line[i]![0], b: 0, c: 0, d: 0 });
    t += GAP;
    events.push({ t, k: RUMMY_INPUT_DISCARD, a: line[i]![1], b: 0, c: 0, d: 0 });
    t += GAP;
  }
  return { events, outTick: t - GAP, turns: line.length };
}

async function startServer(): Promise<{ origin: string; proc: ChildProcess | null }> {
  const url = arg("url");
  if (url) return { origin: url.replace(/\/$/, ""), proc: null };
  const proc = spawn("npx", ["vite", "dev", "--port", String(PORT), "--host", "127.0.0.1", "--strictPort"], {
    stdio: "ignore",
    detached: true,
    env: { ...process.env, NODE_OPTIONS: `${process.env["NODE_OPTIONS"] ?? ""} --max-old-space-size=5120`.trim(), SUPABASE_SERVICE_ROLE_KEY: process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "capture-tool-placeholder" },
  });
  const origin = `http://127.0.0.1:${PORT}`;
  for (let i = 0; i < 180; i++) {
    try {
      if ((await fetch(`${origin}/practice`)).ok) return { origin, proc };
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error("dev server did not start");
}

/** One practice round at a level: the page, its dealt seed, and the clock's ms at the stage's start. */
async function openRound(browser: Browser, origin: string, level: string, size: readonly [number, number]): Promise<{ page: Page; seed: number; close: () => Promise<void> }> {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: DPR });
  await context.addInitScript(`try { localStorage.setItem("duelz-levels:v1", JSON.stringify({ catalogue: ${JSON.stringify(level)}, games: {} })); } catch {}`);
  const page = await context.newPage();
  let seed: number | null = null;
  await page.route("**/_serverFn/**", async (route) => {
    const name = serverFnName(route.request().url());
    if (process.env.RC_DEBUG) console.log("serverFn", name);
    if (!/practiceGenerate/.test(name)) return route.continue();
    const response = await route.fetch().catch(() => null);
    if (!response) return route.abort().catch(() => undefined);
    const text = await response.text();
    if (process.env.RC_DEBUG) console.log(text.slice(0, 600));
    // Seroval: the puzzle's keys ("type", "seed", …) and then its values in the same order.
    const m = /"k":\["type","seed"[^\]]*\],"v":\[\{"t":1,"s":"rummy"\},\{"t":0,"s":(\d+)\}/.exec(text);
    if (m) seed = Number(m[1]);
    return route.fulfill({ response, body: text });
  });
  await page.clock.install();
  await page.goto(practiceGameUrl(origin, "rummy"), { waitUntil: "domcontentloaded" });
  const ready = page.getByRole("button", { name: /^Ready/ }).first();
  // The first practice deal compiles the server's generator (a minute or more on a cold dev server): real time, with the
  // fake clock stepped alongside so the page's own timers run.
  for (let i = 0; i < 400 && !(await ready.isVisible().catch(() => false)); i++) {
    await page.clock.runFor(500);
    await page.waitForTimeout(500);
  }
  if (seed === null) throw new Error("no seed read from the practice deal");
  return { page, seed, close: () => context.close() };
}

/** openRound, tried again (a cold or restarted dev server can drop the first deal). */
async function openRoundRetry(browser: Browser, origin: string, level: string, size: readonly [number, number]) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await openRound(browser, origin, level, size);
    } catch (e) {
      if (attempt >= 3) throw e;
      console.log(`${level} ${size.join("x")}: retry (${String(e).split("\n")[0]})`);
    }
  }
}

type Seen = { turns: number; drew: number; ended: number; tick: number };

/** Steps the fake clock a frame at a time until the drawn state matches, then `extra` ticks more. */
async function until(page: Page, pred: (s: Seen) => boolean, extra: number) {
  for (let i = 0; i < 20_000; i++) {
    const s = (await page.evaluate(() => {
      const st = (window as unknown as { __duelzRummyState?: Seen }).__duelzRummyState;
      return st ? { turns: st.turns, drew: st.drew, ended: st.ended, tick: st.tick } : null;
    })) as Seen | null;
    if (s && pred(s)) break;
    await page.clock.runFor(50);
  }
  if (extra) await settle(page, Math.round((extra / 60) * 1000));
}

/** Runs the fake clock `ms` in frame-sized steps, so the stage draws along. */
async function settle(page: Page, ms: number) {
  for (let t = 0; t < ms; t += 50) await page.clock.runFor(Math.min(50, ms - t));
  await page.waitForTimeout(150);
}

/** On to the reveal and its score landed. */
async function toReveal(page: Page) {
  for (let i = 0; i < 400 && !(await page.locator("[data-arcade-reveal], [data-reveal-score]").count()); i++) await page.clock.runFor(100);
  await settle(page, 2500);
  await page.waitForTimeout(600);
}

async function shot(page: Page, name: string, level: string, size: readonly [number, number]) {
  await page.screenshot({ path: join(OUT, `${name}-${level}-${size[0]}x${size[1]}.png`) });
}

async function run() {
  mkdirSync(OUT, { recursive: true });
  const { origin, proc } = await startServer();
  const { chromium } = await import("playwright");
  const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
  try {
    for (const size of SIZES) {
      for (const level of LEVELS) {
        // The win.
        {
          const { page, seed, close } = await openRoundRetry(browser, origin, level, size);
          const { events, turns } = witnessEvents(seed, level);
          await page.evaluate((log) => ((window as unknown as { __DUELZ_AUDIT_INPUT__: unknown }).__DUELZ_AUDIT_INPUT__ = { events: log }), events);
          await page.getByRole("button", { name: /^Ready/ }).first().click();
          const mid = Math.min(2, turns - 1);
          await until(page, (s) => s.turns === mid && s.drew < 0, 30);
          await shot(page, "play", level, size);
          await until(page, (s) => s.turns === mid && s.drew >= 0, 30);
          await shot(page, "drawn", level, size);
          await until(page, (s) => s.turns === turns - 1 && s.drew < 0, 30);
          await shot(page, "one-away", level, size);
          await until(page, (s) => s.ended === 1, 0);
          await settle(page, 700);
          await shot(page, "win-rummy", level, size);
          await settle(page, 2900);
          await shot(page, "win-banked", level, size);
          await toReveal(page);
          await shot(page, "reveal-win", level, size);
          await close();
        }
        // The buzzer: the line stopped two turns short.
        {
          const { page, seed, close } = await openRoundRetry(browser, origin, level, size);
          const { turns } = witnessEvents(seed, level);
          const short = witnessEvents(seed, level, Math.max(1, turns - 2)).events;
          await page.evaluate((log) => ((window as unknown as { __DUELZ_AUDIT_INPUT__: unknown }).__DUELZ_AUDIT_INPUT__ = { events: log }), short);
          await page.getByRole("button", { name: /^Ready/ }).first().click();
          await until(page, (s) => s.ended !== 0, 0);
          await settle(page, 100);
          await shot(page, "loss-buzzer", level, size);
          await settle(page, 1600);
          await shot(page, "loss-banked", level, size);
          await toReveal(page);
          await shot(page, "reveal-loss", level, size);
          await close();
        }
        console.log(`${size[0]}x${size[1]} ${level}: done`);
      }
    }
  } finally {
    await browser.close();
    if (proc?.pid) process.kill(-proc.pid);
  }
}

await run();
process.exit(0);
