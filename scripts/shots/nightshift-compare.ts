/**
 * Night Shift's build beside its signed gallery (Dec 2026, the second half), a tool, not a check: the registered game in
 * the real practice route at 375×667 and 390×844, one round per level on Playwright's fake clock. The win is the oracle's
 * proved run played on the arrow keys (each step pressed early in the beat before the one it lands on, the fake clock
 * never ahead of real time); the buzzer is a run that walks into a torch once and then waits out the clock. Frames: start,
 * sneak (mid floor 1), spotted, battery carried, floor 3, the win's finish and RUN BANKED, the reveal; the buzzer's
 * finish, RUN BANKED and reveal. Writes .shots/nightshift-compare/<frame>-<level>-<w>x<h>.png.
 *
 *   bun scripts/shots/nightshift-compare.ts [--url=<origin>] [--levels=easy,normal,hard,expert] [--sizes=375x667,390x844] [--runs=win,loss]
 */
import { existsSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import type { Browser, Page } from "playwright";

import { NS_BEAT, NS_FLOORS, nightshiftGameFor, nsCol, nsOracleTap, nsRow, nsStep, type NsState } from "../../src/lib/arcade/nightshift";
import type { Level } from "../../src/lib/levels/levels";
import { practiceGameUrl } from "../practice-side-lib";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = resolve(".shots/nightshift-compare");
const LEVELS = (arg("levels") ?? "easy,normal,hard,expert").split(",") as Level[];
const SIZES = (arg("sizes") ?? "375x667,390x844").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const RUNS = (arg("runs") ?? "win,loss").split(",");
const ORIGIN = (arg("url") ?? "http://127.0.0.1:5194").replace(/\/$/, "");
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
const TICK_MS = 1000 / 60;

interface Live {
  tick: number;
  fi: number;
  fTick: number;
  pos: number;
  seed: number;
  level: Level;
  battery: number;
  seen: number;
  ended: number;
  lastSeenTick: number;
}

async function openRound(browser: Browser, level: Level, size: readonly [number, number]) {
  const context = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: 1 });
  await context.addInitScript(`try { localStorage.setItem("duelz-levels:v1", JSON.stringify({ catalogue: ${JSON.stringify(level)}, games: {} })); } catch {}`);
  const page = await context.newPage();
  await page.clock.install();
  await page.goto(practiceGameUrl(ORIGIN, "nightshift"), { waitUntil: "domcontentloaded" });
  const ready = page.getByRole("button", { name: /^Ready/ }).first();
  for (let i = 0; i < 400 && !(await ready.isVisible().catch(() => false)); i++) {
    await page.clock.runFor(500);
    await page.waitForTimeout(500);
  }
  // The fake clock runs at real pace once installed: hold it before the round starts, so each key lands in its beat.
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
  await ready.click();
  for (let i = 0; i < 2000 && !(await live(page)); i++) {
    await page.clock.runFor(TICK_MS);
    await page.waitForTimeout(20);
  }
  return { page, close: () => context.close() };
}

// Null once the page has moved on (the round over and the route left).
const live = (page: Page) =>
  page.evaluate(() => {
    const s = (window as unknown as { __duelzNightshiftState?: Record<string, unknown> }).__duelzNightshiftState;
    return s ? ({ tick: s.tick, fi: s.fi, fTick: s.fTick, pos: s.pos, seed: s.seed, level: s.level, battery: s.battery, seen: s.seen, ended: s.ended, lastSeenTick: s.lastSeenTick } as Live) : null;
  }).catch(() => null);

/** Real ms at the run's start: the fake clock must never run ahead of real time. */
const realZero = new WeakMap<Page, number>();
async function advance(page: Page, ms: number) {
  if (!realZero.has(page)) realZero.set(page, Date.now());
  const s = await live(page);
  const ahead = ((s?.tick ?? 0) + ms / TICK_MS) * TICK_MS - (Date.now() - realZero.get(page)!);
  if (ahead > 0) await page.waitForTimeout(ahead);
  await page.clock.runFor(ms);
}

/** The oracle's moves for this deal: [floor, the beat it lands on, the tile], from a local run of the same sim. */
function oracleMoves(seed: number, level: Level): { fi: number; beat: number; tile: number }[] {
  const game = nightshiftGameFor(level);
  let s: NsState = game.init(seed);
  const out: { fi: number; beat: number; tile: number }[] = [];
  for (let i = 0; i < game.runTicks && !s.ended; i++) {
    const ev = nsOracleTap(s);
    if (ev) out.push({ fi: s.fi, beat: (s.fTick + 1) / NS_BEAT, tile: ev.a + ev.b * 12 });
    s = nsStep(s, ev);
  }
  return out;
}

const ARROW = (from: number, to: number) => {
  const dx = nsCol(to) - nsCol(from);
  const dy = nsRow(to) - nsRow(from);
  return dx > 0 ? "ArrowRight" : dx < 0 ? "ArrowLeft" : dy > 0 ? "ArrowDown" : dy < 0 ? "ArrowUp" : null;
};

async function shot(page: Page, name: string, level: string, size: readonly [number, number]) {
  await page.waitForTimeout(120);
  await page.screenshot({ path: join(OUT, `${name}-${level}-${size[0]}x${size[1]}.png`) });
}

async function toReveal(page: Page) {
  for (let i = 0; i < 600 && !(await page.locator("[data-nightshift-reveal]").count()); i++) await advance(page, 100);
  for (let t = 0; t < 2500; t += 50) await page.clock.runFor(50);
  await page.waitForTimeout(700);
}

async function winRun(browser: Browser, level: Level, size: readonly [number, number]) {
  const { page, close } = await openRound(browser, level, size);
  const s0 = (await live(page))!;
  const moves = oracleMoves(s0.seed, s0.level);
  const shots = new Set<string>();
  let k = 0;
  for (let guard = 0; guard < 20_000; guard++) {
    const s = (await live(page))!;
    if (s.ended) break;
    if (!shots.has("start") && s.tick > 20) {
      shots.add("start");
      await shot(page, "start", level, size);
    }
    if (!shots.has("sneak") && s.fi === 0 && s.fTick > 100) {
      shots.add("sneak");
      await shot(page, "sneak", level, size);
    }
    if (!shots.has("battery") && s.fi === 1 && s.battery) {
      shots.add("battery");
      await shot(page, "battery", level, size);
    }
    if (!shots.has("floor3") && s.fi === 2 && s.fTick > 30) {
      shots.add("floor3");
      await shot(page, "floor3", level, size);
    }
    while (k < moves.length && (moves[k]!.fi < s.fi || (moves[k]!.fi === s.fi && moves[k]!.beat * NS_BEAT <= s.fTick))) k++;
    const m = moves[k];
    // Press in the beat before the move lands (after that beat's own step): the sim reads the target on the beat.
    if (m && m.fi === s.fi && m.beat * NS_BEAT - s.fTick <= NS_BEAT - 2) {
      const key = ARROW(s.pos, m.tile);
      if (key) await page.keyboard.press(key);
      k++;
    }
    await advance(page, TICK_MS);
  }
  const end = (await live(page))!;
  console.log(`${size[0]}x${size[1]} ${level} win: floors ${end.fi}, seen ${end.seen}`);
  for (const [name, ms] of [["win-1", 500], ["win-2", 900], ["win-3", 1000], ["win-4", 700], ["win-banked", 1200]] as const) {
    for (let t = 0; t < ms; t += 50) await page.clock.runFor(50);
    await shot(page, name, level, size);
  }
  await toReveal(page);
  await shot(page, "reveal-win", level, size);
  await close();
}

async function lossRun(browser: Browser, level: Level, size: readonly [number, number]) {
  const { page, close } = await openRound(browser, level, size);
  const s0 = (await live(page))!;
  const moves = oracleMoves(s0.seed, s0.level);
  // Walk the oracle's path a beat early from its fourth move: into a torch, sooner or later.
  let spotted = false;
  let k = 0;
  for (let guard = 0; guard < 60_000; guard++) {
    const s = await live(page);
    if (!s || s.ended) break;
    if (!spotted && s.seen > 0) {
      spotted = true;
      for (let t = 0; t < 4; t++) await advance(page, TICK_MS);
      await shot(page, "spotted", level, size);
    }
    if (!spotted && s.fi === 0) {
      const m = moves[k];
      if (m && m.fi === 0) {
        const key = ARROW(s.pos, m.tile);
        if (key && s.fTick % NS_BEAT === 2) {
          await page.keyboard.press(key);
          k++;
        } else if (!key) k++;
      }
      await advance(page, TICK_MS);
    } else await advance(page, 200);
  }
  const end = await live(page);
  console.log(`${size[0]}x${size[1]} ${level} loss: floors ${end?.fi} of ${NS_FLOORS}, seen ${end?.seen}`);
  for (const [name, ms] of [["loss-1", 300], ["loss-2", 400], ["loss-3", 400], ["loss-banked", 1000]] as const) {
    for (let t = 0; t < ms; t += 50) await page.clock.runFor(50);
    await shot(page, name, level, size);
  }
  await toReveal(page);
  await shot(page, "reveal-loss", level, size);
  await close();
}

mkdirSync(OUT, { recursive: true });
const { chromium } = await import("playwright");
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
try {
  for (const size of SIZES)
    for (const level of LEVELS) {
      if (RUNS.includes("win")) await winRun(browser, level, size);
      if (RUNS.includes("loss")) await lossRun(browser, level, size);
    }
} finally {
  await browser.close();
}
process.exit(0);
