/**
 * Gold Rush's sheets beside the signed round-3 mockup (#752: screenshots/new-games-dec-2026/goldrush/): the built game
 * in the real practice page, at 375 × 667 and 390 × 844, played through the dev audit hook (src/lib/arcade/auditInput.ts)
 * with logs worked out in Node for the deal the page was given (every practice deal is one of the proved seeds, so the
 * oracle's log is a real 200 run). A design tool, not a check.
 *
 *   bun scripts/shots/goldrush-shots.ts [--url=<origin>] [--out=screenshots/new-games-dec-2026/goldrush/built] [--sizes=375x667,390x844] [--only=hard]
 *
 * Frames (<out>/goldrush-<frame>-<w>x<h>.png), named as the mockup's:
 *   start      Normal, the first second of play;
 *   play-a     Normal, a rock shaken loose (LOOSE) with the prop armed;
 *   play-b     Normal, the choice at the second depth's open chamber (EXIT / DEEPER signs, Exit and Deeper keys);
 *   win        Normal, the gold finish (out with every gem);
 *   loss       Normal, the red finish: the oracle's run until a held direction walks the digger under a rock;
 *   reveal     Normal, the reveal of the win run;
 *   easy … expert  each level a few seconds in (Hard: a TNT blast, BOOM).
 */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium, type Browser, type Page } from "playwright";

import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { goldrushGameFor, goldrushInChamber, goldrushOpen, GR_ARM_PROP, GR_ARM_TNT, GR_DOWN, GR_INPUT, GR_LEFT, GR_RELEASE, GR_RIGHT, GR_UP, type GoldrushState } from "../../src/lib/arcade/goldrush";
import type { Level } from "../../src/lib/levels/levels";
import { goldrushOracleRun } from "../goldrush-oracle";
import { practiceGameUrl } from "../practice-side-lib";
import { isPracticeGrade } from "./driver";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = opt("out") ?? "screenshots/new-games-dec-2026/goldrush/built";
const PORT = 5193;
const ONLY = opt("only") === "hard";
const SIZES: readonly (readonly [number, number])[] = (opt("sizes") ?? "375x667,390x844").split(",").map((v) => v.split("x").map(Number) as [number, number]);

async function startServer(): Promise<{ origin: string; proc: ChildProcess | null }> {
  const url = opt("url");
  if (url) return { origin: url.replace(/\/$/, ""), proc: null };
  const proc = spawn("npx", ["vite", "dev", "--port", String(PORT), "--host", "127.0.0.1", "--strictPort"], {
    stdio: "ignore",
    detached: true,
    env: {
      ...process.env,
      NODE_OPTIONS: `${process.env["NODE_OPTIONS"] ?? ""} --max-old-space-size=5120`.trim(),
      SUPABASE_SERVICE_ROLE_KEY: process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "capture-tool-placeholder",
    },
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

/** Plays a log in Node, returning the state at each tick (index = tick). */
function states(level: Level, seed: number, events: readonly ArcadeInputEvent[], upTo: number): GoldrushState[] {
  const game = goldrushGameFor(level);
  const byTick = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const out = [s];
  while (!s.ended && s.tick < upTo) {
    s = game.step(s, byTick.get(s.tick + 1) ?? null);
    out.push(s);
  }
  return out;
}

/**
 * The oracle's log cut at a tick, then a few steps one way and a stop: the first such run that ends crushed under a
 * rock (preferring the second depth, as the mockup's loss).
 */
export function crushLog(level: Level, seed: number): { events: ArcadeInputEvent[]; at: number } | null {
  const o = goldrushOracleRun(seed, level);
  const trace = states(level, seed, o.events, 99_999);
  const game = goldrushGameFor(level);
  const ticks = trace.map((_, t) => t).filter((t) => t % 10 === 0);
  const order = [...ticks.filter((t) => trace[t]!.depth === 1), ...ticks.filter((t) => trace[t]!.depth !== 1)];
  for (const t of order) {
    const base = trace[t]!;
    if (base.ended || base.busy > base.tick || base.pack < 3) continue;
    // A step sideways under a rock, then dig straight down: the rock shakes loose and falls faster than he digs.
    for (const dir of [GR_LEFT, GR_RIGHT]) {
      const W = base.cave.cols;
      const x = (base.at % W) + (dir === GR_RIGHT ? 1 : -1);
      if (x < 0 || x >= W || base.grid[base.at + (dir === GR_RIGHT ? 1 : -1) - W] !== 2) continue;
      const extra: ArcadeInputEvent[] = [{ t: t + 1, k: GR_INPUT, a: dir, b: 0, c: 0, d: 0 }];
      let s = game.step(base, extra[0]!);
      for (let i = 0; i < 600 && !s.ended; i++) {
        let input: ArcadeInputEvent | null = null;
        if (extra.length === 1 && s.busy <= s.tick + 1) {
          input = { t: s.tick + 1, k: GR_INPUT, a: GR_DOWN, b: 0, c: 0, d: 0 };
          extra.push(input);
        }
        s = game.step(s, input);
      }
      if (s.ended === 2 && s.why === 1) return { events: [...o.events.filter((e) => e.t <= t), ...extra], at: s.tick };
    }
  }
  return null;
}

const ev = (t: number, a: number): ArcadeInputEvent => ({ t, k: GR_INPUT, a, b: 0, c: 0, d: 0 });

/** The oracle's log up to the second depth's open chamber, then a release: he stands at the choice. */
export function choiceLog(level: Level, seed: number): { events: ArcadeInputEvent[]; at: number } | null {
  const o = goldrushOracleRun(seed, level);
  const trace = states(level, seed, o.events, 99_999);
  const at = trace.findIndex((s) => s.depth === 1 && !s.ended && goldrushOpen(s) && goldrushInChamber(s) && s.busy <= s.tick);
  if (at < 0) return null;
  return { events: [...o.events.filter((e) => e.t < at), ev(at, GR_RELEASE)], at };
}

/** The crush run, with the prop armed once the rock has started to shake (LOOSE shows, the prop key is lit). */
export function looseLog(level: Level, seed: number): { events: ArcadeInputEvent[]; at: number } | null {
  const crush = crushLog(level, seed);
  if (!crush) return null;
  const trace = states(level, seed, crush.events, 99_999);
  const w = trace.findIndex((s) => s.rocks.some((r) => r.st === 1));
  if (w < 0) return null;
  const used = new Set(crush.events.map((e) => e.t));
  let t = w + 1;
  while (used.has(t)) t++;
  return { events: [...crush.events, ev(t, GR_ARM_PROP)].sort((a, b) => a.t - b.t), at: t };
}

/** The oracle's log with the TNT armed while he digs: the next move blasts. `at` is the blast's tick. */
export function boomLog(level: Level, seed: number): { events: ArcadeInputEvent[]; at: number } | null {
  const o = goldrushOracleRun(seed, level);
  const game = goldrushGameFor(level);
  for (let t = 150; t < 1200; t += 10) {
    if (o.events.some((e) => e.t === t)) continue;
    const events = [...o.events.filter((e) => e.t < t), ev(t, GR_ARM_TNT), ...o.events.filter((e) => e.t > t)];
    const byTick = new Map(events.map((e) => [e.t, e]));
    let s = game.init(seed);
    let blast = -1;
    while (!s.ended && s.tick < t + 200) {
      s = game.step(s, byTick.get(s.tick + 1) ?? null);
      if (blast < 0 && s.pops.some((p) => p.k === 5)) blast = s.tick;
      if (blast >= 0 && s.tick > blast + 40) break;
    }
    if (blast > 0 && s.depth === 0 && !s.ended) return { events, at: blast };
  }
  return null;
}

interface Shot {
  name: string;
  /** Wall-clock ms after the stage mounts (or "end": the run's finish, "reveal": the reveal). */
  at: number | "end" | "reveal" | "breakdown";
}

async function run(browser: Browser, origin: string, size: readonly [number, number], level: Level, plan: (seed: number) => { events: ArcadeInputEvent[]; shots: Shot[] } | null): Promise<boolean> {
  const [w, h] = size;
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await context.addInitScript(`try { localStorage.setItem("duelz-levels:v1", JSON.stringify({ catalogue: ${JSON.stringify(level)}, games: {} })); } catch {}`);
  const page: Page = await context.newPage();
  let seed: number | null = null;
  page.on("response", async (res) => {
    if (!/_serverFn/.test(res.url())) return;
    try {
      const text = await res.text();
      const m = /"k":\["type","seed","goldrushRev"[^\]]*\],"v":\[\{"t":1,"s":"goldrush"\},\{"t":0,"s":(-?\d+)\}/.exec(text);
      if (m) seed = Number(m[1]);
    } catch {
      /* a streamed or closed body */
    }
  });
  await page.goto(practiceGameUrl(origin, "goldrush"), { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /^Ready/ }).first().waitFor({ timeout: 180_000 });
  for (let i = 0; i < 100 && seed === null; i++) await page.waitForTimeout(100);
  if (seed === null) throw new Error("no Gold Rush deal seen");
  const planned = plan(seed);
  if (!planned) {
    await context.close();
    return false;
  }
  const { events, shots } = planned;
  await page.evaluate((ev) => {
    (window as unknown as { __DUELZ_AUDIT_INPUT__: unknown }).__DUELZ_AUDIT_INPUT__ = { events: ev };
  }, events);
  await page.getByRole("button", { name: /^Ready/ }).first().click();
  await page.locator("[data-game-stage]").first().waitFor({ timeout: 30_000 });
  const t0 = Date.now();
  for (const shot of shots) {
    if (typeof shot.at === "number") {
      const wait = shot.at - (Date.now() - t0);
      if (wait > 0) await page.waitForTimeout(wait);
    } else if (shot.at === "end") {
      await page.waitForRequest((r) => isPracticeGrade(r.url()), { timeout: 150_000 });
      await page.waitForTimeout(900);
    } else if (shot.at === "reveal") {
      await page.locator("[data-reveal-score], [data-arcade-reveal]").first().waitFor({ timeout: 150_000 });
      await page.waitForTimeout(2400);
    } else {
      await page.getByText("See breakdown").first().click();
      await page.waitForTimeout(1500);
    }
    await page.screenshot({ path: join(OUT, `goldrush-${shot.name}-${w}x${h}.png`) });
    console.log(`  goldrush-${shot.name}-${w}x${h}.png`);
  }
  await context.close();
  return true;
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const { origin, proc } = await startServer();
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
  try {
    for (const size of SIZES) {
      // The win run: the oracle's whole log; start, play-b, the finish and the reveal.
      const ms = (tick: number) => Math.round((tick * 1000) / 60);
      if (!ONLY) {
        await run(browser, origin, size, "normal", (seed) => {
          const o = goldrushOracleRun(seed, "normal");
          return {
            events: o.events,
            shots: [
              { name: "start", at: 700 },
              { name: "win", at: ms(o.result.state.tick) + 1300 },
              { name: "reveal", at: "reveal" },
              { name: "breakdown", at: "breakdown" },
            ],
          };
        });
        // The choice at the second depth's open chamber.
        await run(browser, origin, size, "normal", (seed) => {
          const c = choiceLog("normal", seed);
          return c ? { events: c.events, shots: [{ name: "play-b", at: ms(c.at) + 900 }] } : null;
        });
        // A rock shaken loose with the prop armed (a few frames into the wobble).
        for (let tries = 0; tries < 8; tries++) {
          const done = await run(browser, origin, size, "normal", (seed) => {
            const l = looseLog("normal", seed);
            return l ? { events: l.events, shots: [{ name: "play-a", at: ms(l.at) + 150 }] } : null;
          });
          if (done) break;
        }
        // The crush.
        for (let tries = 0; tries < 8; tries++) {
          const done = await run(browser, origin, size, "normal", (seed) => {
            const crush = crushLog("normal", seed);
            return crush ? { events: crush.events, shots: [{ name: "loss", at: ms(crush.at) + 1100 }] } : null;
          });
          if (done) break;
        }
        for (const level of ["easy", "normal", "expert"] as const) {
          await run(browser, origin, size, level, (seed) => ({ events: goldrushOracleRun(seed, level).events, shots: [{ name: level, at: 4200 }] }));
        }
      }
      // Hard: the TNT just blew (BOOM); a new deal if the frame would miss it.
      for (let tries = 0; tries < 4; tries++) {
        const done = await run(browser, origin, size, "hard", (seed) => {
          const b = boomLog("hard", seed);
          return b ? { events: b.events, shots: [{ name: "hard", at: ms(b.at) + 200 }] } : null;
        });
        if (done) break;
      }
    }
  } finally {
    await browser.close();
    if (proc?.pid) process.kill(-proc.pid);
  }
}

if (import.meta.main) await main();
