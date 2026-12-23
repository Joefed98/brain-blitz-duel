/**
 * Touchdown's sheets beside the signed round-3 mockup (#752: screenshots/new-games-dec-2026/touchdown/): the built game
 * in the real practice page, at 375 × 667 and 390 × 844, played through the dev audit hook (src/lib/arcade/auditInput.ts)
 * with logs worked out in Node for the deal the page was given (every practice deal is one of the proved seeds, so the
 * oracle's log is a real 200 run). A design tool, not a check.
 *
 *   bun scripts/shots/touchdown-shots.ts [--url=<origin>] [--out=screenshots/new-games-dec-2026/touchdown/built] [--sizes=375x667,390x844]
 *
 * Frames (<out>/touchdown-<frame>-<w>x<h>.png), named as the mockup's:
 *   start      Normal, the first second of play;
 *   play-a     Normal, a gust's front rolling in (its chip counting down);
 *   play-b     Normal, a later pad on short final, burning;
 *   win        Normal, the last pad landed (the clean finish);
 *   loss       Normal, the oracle's run to the third pad, then leant hard right with no burn: a crash;
 *   reveal     Normal, the reveal of the win run (main's practice results);
 *   reveal-map the reveal's map of that run as rooms draw it (touchdownRevealArt), the world's full width;
 *   easy, normal, expert  each level a few seconds in;
 *   hard       Hard, the oracle's run to the fourth pad, then the burn held until the tank runs dry.
 */
import { spawn, type ChildProcess } from "node:child_process";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { chromium, type Browser, type Page } from "playwright";

import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { TD_INPUT, TD_SLIDER_LEVEL, touchdownGameFor, type TouchdownState } from "../../src/lib/arcade/touchdown";
import type { Level } from "../../src/lib/levels/levels";
import { touchdownOracleRun } from "../touchdown-oracle";
import { practiceGameUrl } from "../practice-side-lib";
import { isPracticeGrade } from "./driver";

const args = process.argv.slice(2);
const opt = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const OUT = opt("out") ?? "screenshots/new-games-dec-2026/touchdown/built";
const PORT = 5194;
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
function states(level: Level, seed: number, events: readonly ArcadeInputEvent[], upTo: number): TouchdownState[] {
  const game = touchdownGameFor(level);
  const byTick = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const out = [s];
  while (!s.ended && s.tick < upTo) {
    s = game.step(s, byTick.get(s.tick + 1) ?? null);
    out.push(s);
  }
  return out;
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
      const m = /"k":\["type","seed","touchdownRev"[^\]]*\],"v":\[\{"t":1,"s":"touchdown"\},\{"t":0,"s":(-?\d+)\}/.exec(text);
      if (m) seed = Number(m[1]);
    } catch {
      /* a streamed or closed body */
    }
  });
  await page.goto(practiceGameUrl(origin, "touchdown"), { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: /^Ready/ }).first().waitFor({ timeout: 180_000 });
  for (let i = 0; i < 100 && seed === null; i++) await page.waitForTimeout(100);
  if (seed === null) throw new Error("no Touchdown deal seen");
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
    await page.screenshot({ path: join(OUT, `touchdown-${shot.name}-${w}x${h}.png`) });
    console.log(`  touchdown-${shot.name}-${w}x${h}.png`);
  }
  await context.close();
  return true;
}

/**
 * The reveal's map for the win run, drawn by the real renderer in the dev page at the world's full width (the size the
 * shared reveal's map slot gives it on a phone), as `touchdown-reveal-map-<w>x<h>.png`.
 */
async function revealMap(browser: Browser, origin: string, size: readonly [number, number]): Promise<void> {
  const [w, h] = size;
  const seed = TOUCHDOWN_PROOF_SEED;
  const events = touchdownOracleRun(seed, "normal").events;
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.goto(`${origin}/practice`, { waitUntil: "domcontentloaded" });
  await page.evaluate(
    async ({ seed, events, w }) => {
      const sim = await import(/* @vite-ignore */ "/src/lib/arcade/touchdown.ts");
      const art = await import(/* @vite-ignore */ "/src/lib/arcade/touchdown.renderer.ts");
      const game = sim.touchdownGameFor("normal");
      const byTick = new Map(events.map((e: { t: number }) => [e.t, e]));
      let s = game.init(seed);
      while (!s.ended) s = game.step(s, byTick.get(s.tick + 1) ?? null);
      const cw = w;
      const ch = Math.round((w * 448) / 390);
      const c = document.createElement("canvas");
      c.width = cw * 2;
      c.height = ch * 2;
      c.style.cssText = `position:fixed;left:0;top:0;width:${cw}px;height:${ch}px;z-index:99999`;
      c.id = "td-reveal-map";
      const ctx = c.getContext("2d")!;
      ctx.scale(2, 2);
      art.touchdownRevealArt.draw(ctx, s, { width: cw, height: ch });
      document.body.appendChild(c);
    },
    { seed, events, w },
  );
  await page.locator("#td-reveal-map").screenshot({ path: join(OUT, `touchdown-reveal-map-${w}x${h}.png`) });
  console.log(`  touchdown-reveal-map-${w}x${h}.png`);
  await context.close();
}

/** Normal's first proved deal seed (touchdownDeal.server.ts, server-only), for the reveal map. */
const TOUCHDOWN_PROOF_SEED = 1897714858;

/** The tick each pad starts on (index = pad) in a played log. */
function padStarts(trace: readonly TouchdownState[]): number[] {
  const out = [0];
  for (let t = 1; t < trace.length; t++) if (trace[t]!.pad !== trace[t - 1]!.pad) out.push(t);
  return out;
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const { origin, proc } = await startServer();
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium" });
  const ms = (tick: number) => Math.round((tick * 1000) / 60);
  try {
    for (const size of SIZES) {
      // The win run: the oracle's whole log; start, play-b, the finish and the reveal.
      await run(browser, origin, size, "normal", (seed) => {
        const o = touchdownOracleRun(seed, "normal");
        const trace = states("normal", seed, o.events, 99_999);
        const starts = padStarts(trace);
        // play-b: the fourth pad, the craft burning about 40 px over the pad.
        const p = Math.min(3, starts.length - 1);
        let tb = starts[p]! + 60;
        for (let t = starts[p]!; t < (starts[p + 1] ?? trace.length); t++) {
          const s = trace[t]!;
          if (s.phase === 0 && s.burning && s.deal.padY - (s.y >> 8) < 60) {
            tb = t;
            break;
          }
        }
        return {
          events: o.events,
          shots: [
            { name: "play-b", at: ms(tb) },
            { name: "win", at: ms(o.result.state.tick) + 1300 },
            { name: "reveal", at: "reveal" },
          ],
        };
      });
      // The start: no touch yet (the hint and the ghost thumbs), the craft dropping in.
      await run(browser, origin, size, "normal", () => ({ events: [], shots: [{ name: "start", at: 900 }] }));
      // The reveal's map as rooms draw it (touchdownRevealArt: the last pad, the path, the burns, START and the gusts).
      await revealMap(browser, origin, size);
      // A gust rolling in: half a second before the craft meets the first gust's front (pad 2 or later if pad 1 has none).
      await run(browser, origin, size, "normal", (seed) => {
        const o = touchdownOracleRun(seed, "normal");
        const trace = states("normal", seed, o.events, 99_999);
        const hit = trace.findIndex((s, t) => t > 0 && s.pops.some((q) => q.k === 5 && q.t === s.tick));
        if (hit < 0) return null;
        return { events: o.events, shots: [{ name: "play-a", at: ms(Math.max(60, hit - 40)) }] };
      });
      // The crash: the oracle's log to the third pad, then leant hard right and no burn.
      await run(browser, origin, size, "normal", (seed) => {
        const o = touchdownOracleRun(seed, "normal");
        const trace = states("normal", seed, o.events, 99_999);
        const starts = padStarts(trace);
        const t0 = starts[Math.min(2, starts.length - 1)]! + 10;
        const events = [...o.events.filter((e) => e.t < t0), { t: t0, k: TD_INPUT, a: 8, b: 0, c: 0, d: 0 }];
        const crash = states("normal", seed, events, 99_999).at(-1)!;
        return { events, shots: [{ name: "loss", at: ms(crash.tick) + 1100 }] };
      });
      for (const level of ["easy", "normal", "expert"] as const) {
        await run(browser, origin, size, level, (seed) => ({ events: touchdownOracleRun(seed, level).events, shots: [{ name: level, at: 1600 }] }));
      }
      // Hard: to the fourth pad, then the burn held level until the tank runs dry.
      await run(browser, origin, size, "hard", (seed) => {
        const o = touchdownOracleRun(seed, "hard");
        const trace = states("hard", seed, o.events, 99_999);
        const starts = padStarts(trace);
        const t0 = starts[Math.min(3, starts.length - 1)]! + 1;
        const events = [...o.events.filter((e) => e.t < t0), { t: t0, k: TD_INPUT, a: TD_SLIDER_LEVEL, b: 1, c: 0, d: 0 }];
        const after = states("hard", seed, events, 99_999);
        const dry = after.findIndex((s) => s.dry === 1);
        return { events, shots: [{ name: "hard", at: ms(dry > 0 ? dry + 40 : t0 + 200) }] };
      });
    }
  } finally {
    await browser.close();
    if (proc?.pid) process.kill(-proc.pid);
  }
}

if (import.meta.main) await main();
