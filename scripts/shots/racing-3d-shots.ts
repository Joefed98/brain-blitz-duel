/**
 * Apex's 3D view in the real app (the Sports redesign, Dec 2026; a tool, not a check): the practice round at 390×844 (2×)
 * with the 3D switch on at the FULL tier (`__DUELZ_3D__`, `__DUELZ_3D_FULL__`), driven by a recorded input log (the oracle
 * driver for the deal's own seed and level, computed in Node once the page shows the seed, handed in as the dev audit's
 * input) on a virtual clock, so each picture is a known sim tick or a known time after the run's end.
 *
 *   bun scripts/shots/racing-3d-shots.ts [--url=http://127.0.0.1:5190] [--out=docs/sports-build/racing-shots] [--only=race,win] [--size=375x667]
 *
 * A dev server must be running (`bunx vite dev --port 5190`). Writes `<moment>.png` per moment (raw, 780×1688).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { racingDrive, ORACLE_TUNING } from "../racing-oracle";
import { carAttitude, racingCornerFurniture } from "../../src/lib/three/games/racing3dLayout";
import { RACING_SECTOR_LEN, racingGameFor, racingLevelOf, RACING_SEG, type RacingState } from "../../src/lib/arcade/racing";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";

const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const ORIGIN = arg("url") ?? "http://127.0.0.1:5190";
const OUT = arg("out") ?? "/tmp/racing-3d-shots";
const ONLY = arg("only")?.split(",") ?? null;
/** The viewport (default 390×844; --size=375x667 shoots every moment at the small phone). */
const [VW, VH] = (arg("size") ?? "390x844").split("x").map(Number) as [number, number];
mkdirSync(OUT, { recursive: true });

interface Opened {
  page: Page;
  close: () => Promise<void>;
  seed: number;
  rev: number;
  level: string;
}

type Drive = (seed: number, rev: number, level: string) => ArcadeInputEvent[];

const oracle: Drive = (seed, rev, level) => racingDrive(seed, ORACLE_TUNING, 1, rev, racingLevelOf(level as never)).events;
/** A hot driver (corners taken over the grip limit): the slide, the rear stepping out and the smoke. */
const hot: Drive = (seed, rev, level) => racingDrive(seed, { ...ORACLE_TUNING, share: 1.12, brakeShare: 1.12 }, 1, rev, racingLevelOf(level as never)).events;
/** A slow driver (too slow to finish in 90 s): the time-out. */
const slow: Drive = (seed, rev, level) => racingDrive(seed, { ...ORACLE_TUNING, share: 0.5, brakeShare: 0.5 }, 1, rev, racingLevelOf(level as never)).events;

async function open(opts: { level?: string; scheme?: string; hintSeen?: boolean; drive: Drive; width?: number; height?: number }): Promise<Opened> {
  const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const ctx = await browser.newContext({ viewport: { width: opts.width ?? VW, height: opts.height ?? VH }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log("pageerror", e.message));
  if (process.env["SHOTS_CONSOLE"]) page.on("console", (m) => (m.type() === "warning" || m.type() === "error" ? console.log("console", m.type(), m.text().slice(0, 300)) : undefined));
  await page.clock.install({ time: new Date("2026-12-18T12:00:00Z") });
  const levels = opts.level ? JSON.stringify({ catalogue: "normal", games: { racing: opts.level } }) : null;
  await page.addInitScript(`window.__duelzEffects="full";
window.__DUELZ_3D__=["racing"]; window.__DUELZ_3D_FULL__=true;
try {
  ${levels ? `localStorage.setItem("duelz-levels:v1", ${JSON.stringify(levels)});` : ""}
  ${opts.scheme ? `localStorage.setItem("duelz-apex-steer:v1", ${JSON.stringify(opts.scheme)});` : ""}
  ${opts.hintSeen === false ? 'localStorage.removeItem("duelz-apex-steer-hint:v1");' : 'localStorage.setItem("duelz-apex-steer-hint:v1", JSON.stringify({tilt:true,thumbs:true}));'}
} catch {}
window.__DUELZ_AUDIT_INPUT__={ events: [] };
window.__arcadeProbe=(s)=>{ window.__st={ tick:s.tick, seed:s.seed, rev:s.rev, s:s.s, finishTick:s.finishTick, lv:s.lv }; };`);
  await page.goto(`${ORIGIN}/practice?game=racing`, { timeout: 300_000 });
  const ready = page.getByRole("button", { name: /ready/i }).first();
  await ready.waitFor({ timeout: 300_000 });
  const now = await page.evaluate(() => Date.now());
  await page.clock.pauseAt(now + 50);
  await ready.click();
  let st: { seed: number; rev: number; lv?: { aids: number; road: number } } | null = null;
  for (let i = 0; i < 4000 && !st; i++) {
    st = await page.evaluate(() => (window as unknown as { __st?: { seed: number; rev: number } }).__st ?? null);
    if (!st) await page.clock.runFor(16);
  }
  if (!st) throw new Error("no sim state");
  const level = !st.lv ? "normal" : st.lv.aids === 2 ? "easy" : st.lv.aids === 0 ? "expert" : st.lv.road < 65536 ? "hard" : "normal";
  const events = opts.drive(st.seed, st.rev, level);
  await page.evaluate((ev) => ((window as unknown as { __DUELZ_AUDIT_INPUT__: unknown }).__DUELZ_AUDIT_INPUT__ = { events: ev }), events);
  console.log(`seed ${st.seed} rev ${st.rev} level ${level}, ${events.length} events`);
  return { page, seed: st.seed, rev: st.rev, level, close: () => browser.close() };
}

async function tickNow(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { __st?: { tick: number } }).__st?.tick ?? -1);
}

const skip = (page: Page, on: boolean) => page.evaluate((v) => ((window as unknown as { __DUELZ_3D_SKIP__: boolean }).__DUELZ_3D_SKIP__ = v), on);

async function stepTo(page: Page, tick: number): Promise<void> {
  for (let guard = 0; guard < 400_000; guard++) {
    const t = await tickNow(page);
    if (t >= tick) break;
    // Far from the moment: the frames are observed (sectors, chunks) but not drawn.
    await skip(page, tick - t > 90);
    await page.clock.runFor(tick - t > 30 ? 400 : tick - t > 3 ? 16 : 1);
    if (t >= 0 && guard % 400 === 0) await page.waitForFunction(() => !!document.querySelector("canvas[data-three-shown]"), null, { timeout: 120_000 });
  }
  await page.waitForTimeout(500);
}

/** Runs the clock until the run is over, then `ms` more (the finish animation plays on the page's clock). */
async function afterEnd(page: Page, ms: number): Promise<void> {
  for (let guard = 0; guard < 400_000; guard++) {
    const over = await page.evaluate(() => {
      const s = (window as unknown as { __st?: { finishTick: number; tick: number } }).__st;
      return !!s && (s.finishTick > 0 || s.tick >= 330 + 5400);
    });
    if (over) break;
    await skip(page, true);
    await page.clock.runFor(400);
  }
  await skip(page, false);
  await page.clock.runFor(ms);
  await page.waitForTimeout(500);
}

/** The share of a screenshot's 3D area (sampled) that differs from the frame the view last drew with its HUD (a
 * channel sum over 60): about 0 for the same frame (the stage's 2D layer and DOM add a little), most of it for another. */
async function staleness(png: Buffer, grab: string, rect: { x: number; y: number; width: number; height: number }): Promise<number> {
  const shotImg = await loadImage(png);
  const grabImg = await loadImage(Buffer.from(grab.split(",")[1]!, "base64"));
  const w = Math.round(rect.width * 2), h = Math.round(rect.height * 2);
  const a = createCanvas(w, h), b = createCanvas(w, h);
  a.getContext("2d").drawImage(shotImg, -rect.x * 2, -rect.y * 2);
  b.getContext("2d").drawImage(grabImg, 0, 0, w, h);
  const da = a.getContext("2d").getImageData(0, 0, w, h).data, db = b.getContext("2d").getImageData(0, 0, w, h).data;
  let n = 0, off = 0;
  for (let i = 0; i < da.length; i += 4 * 13) {
    n++;
    if (Math.abs(da[i]! - db[i]!) + Math.abs(da[i + 1]! - db[i + 1]!) + Math.abs(da[i + 2]! - db[i + 2]!) > 60) off++;
  }
  return (off / n) * 100;
}

async function shot(page: Page, name: string): Promise<void> {
  await skip(page, false);
  const file = join(OUT, `${name}.png`);
  // Software GL in a headless browser can present an older WebGL frame than the one last drawn (the HUD canvas is
  // current, the 3D one is not). Each try draws one frame, grabs it in the task that drew it (the view's dev-only
  // grab), screenshots, and keeps the screenshot once its 3D area matches the grab.
  let last = Infinity;
  for (let attempt = 0; attempt < 8; attempt++) {
    await page.evaluate(() => ((window as unknown as { __DUELZ_3D_GRAB__?: boolean | string }).__DUELZ_3D_GRAB__ = true));
    await page.clock.runFor(17);
    await page.waitForTimeout(400 + attempt * 300);
    const png = await page.screenshot();
    const grab = await page.evaluate(() => (window as unknown as { __DUELZ_3D_GRAB__?: boolean | string }).__DUELZ_3D_GRAB__);
    const rect = await page.evaluate(() => document.querySelector("canvas[data-three-fill]")?.getBoundingClientRect().toJSON() ?? null);
    writeFileSync(file, png);
    if (typeof grab !== "string" || !rect) break;
    last = await staleness(png, grab, rect);
    if (last < 4) break;
    console.log(`${name}: the screenshot shows an older 3D frame (${last.toFixed(1)} % differs), again`);
  }
  if (last >= 4 && last !== Infinity) console.log(`${name}: WARNING still differs from the drawn frame (${last.toFixed(1)} %)`);
  else if (last !== Infinity) console.log(`${name}: matches the drawn frame (${last.toFixed(1)} % differs)`);
  if (process.env["SHOTS_DEBUG"])
    console.log(
      await page.evaluate(() =>
        JSON.stringify(
          [...document.querySelectorAll("canvas")].map((c) => ({ a: [...c.attributes].map((x) => `${x.name}=${x.value.slice(0, 80)}`).join(" "), w: c.width, h: c.height, r: c.getBoundingClientRect().toJSON() })),
        ),
      ),
    );
  console.log(`wrote ${file}`);
}

const want = (m: string) => !ONLY || ONLY.includes(m);

/** The tick the oracle's run reaches a race distance. */
function tickAt(seed: number, rev: number, level: string, s: number): number {
  const game = racingGameFor(rev, racingLevelOf(level as never));
  const events = oracle(seed, rev, level);
  const by = new Map(events.map((e) => [e.t, e]));
  let st: RacingState = game.init(seed);
  while (!game.isOver(st) && st.s < s) st = game.step(st, by.get(st.tick + 1) ?? null);
  return st.tick;
}

if (want("race")) {
  const o = await open({ drive: oracle });
  const furniture = racingCornerFurniture({ seed: o.seed, rev: o.rev, lv: racingLevelOf(o.level as never) ?? undefined });
  // Approaching the first corner's 150 board: the boards, the sign and the braking strip ahead.
  const first = furniture[0]!.laps[0]!;
  const brakingTick = tickAt(o.seed, o.rev, o.level, first.boards[0] - 26 * RACING_SEG);
  // The slide: the tick of the oracle's run furthest over the grip limit (the rear out, the smoke), after the boards.
  const game = racingGameFor(o.rev, racingLevelOf(o.level as never));
  const by = new Map(oracle(o.seed, o.rev, o.level).map((e) => [e.t, e]));
  let st: RacingState = game.init(o.seed);
  let slideTick = 0;
  let most = 0;
  while (!game.isOver(st)) {
    st = game.step(st, by.get(st.tick + 1) ?? null);
    const a = carAttitude(st);
    if (st.tick > brakingTick + 30 && st.tick < 330 + 60 * 40 && a.slide > most) {
      most = a.slide;
      slideTick = st.tick;
    }
  }
  await stepTo(o.page, brakingTick);
  await shot(o.page, "race-braking");
  if (slideTick > 0) {
    console.log(`slide ${most.toFixed(2)} at tick ${slideTick}`);
    await stepTo(o.page, slideTick);
    await shot(o.page, "slide");
  }
  await o.close();
}

if (want("slide")) {
  const o = await open({ drive: hot });
  const game = racingGameFor(o.rev, racingLevelOf(o.level as never));
  const by = new Map(hot(o.seed, o.rev, o.level).map((e) => [e.t, e]));
  let st: RacingState = game.init(o.seed);
  let slideTick = 0;
  let most = 0;
  while (!game.isOver(st) && st.tick < 330 + 60 * 30) {
    st = game.step(st, by.get(st.tick + 1) ?? null);
    const a = carAttitude(st);
    if (a.slide > most) {
      most = a.slide;
      slideTick = st.tick;
    }
  }
  console.log(`slide ${most.toFixed(2)} at tick ${slideTick}`);
  await stepTo(o.page, slideTick);
  await shot(o.page, "slide");
  await o.close();
}

if (want("race375")) {
  const o = await open({ drive: oracle, width: 375, height: 667 });
  const furniture = racingCornerFurniture({ seed: o.seed, rev: o.rev, lv: racingLevelOf(o.level as never) ?? undefined });
  await stepTo(o.page, tickAt(o.seed, o.rev, o.level, furniture[0]!.laps[0]!.boards[0] - 26 * RACING_SEG));
  await shot(o.page, "race-375x667");
  await o.close();
}

if (want("win")) {
  const o = await open({ drive: oracle });
  // Lap 2, just after sector 2's line (the gap to lap 1's sector 2), then on to the flag.
  await stepTo(o.page, tickAt(o.seed, o.rev, o.level, 6 * RACING_SECTOR_LEN + 6 * RACING_SEG));
  await shot(o.page, "gap-chip");
  await afterEnd(o.page, 300);
  await shot(o.page, "win-0");
  for (const [ms, n] of [[900, 1], [1100, 2], [1000, 3]] as const) {
    await o.page.clock.runFor(ms);
    await o.page.waitForTimeout(400);
    await shot(o.page, `win-${n}`);
  }
  await o.close();
}

if (want("loss")) {
  const o = await open({ drive: slow });
  await afterEnd(o.page, 400);
  await shot(o.page, "loss-0");
  for (const [ms, n] of [[700, 1], [800, 2], [1200, 3]] as const) {
    await o.page.clock.runFor(ms);
    await o.page.waitForTimeout(400);
    await shot(o.page, `loss-${n}`);
  }
  await o.close();
}

if (want("easy")) {
  const o = await open({ level: "easy", drive: oracle });
  await stepTo(o.page, 330 + 60 * 9);
  await shot(o.page, "easy-line");
  await o.close();
}

if (want("tilt")) {
  const o = await open({ scheme: "tilt", hintSeen: false, drive: oracle });
  await stepTo(o.page, 330 + 60 * 3);
  await shot(o.page, "controls-tilt");
  await o.close();
}

if (want("thumbs")) {
  const o = await open({ scheme: "thumbs", hintSeen: false, drive: oracle });
  await stepTo(o.page, 330 + 60 * 3);
  // A thumb held on the right zone (display: the held zone lights gold).
  await o.page.mouse.move(330, 760);
  await o.page.mouse.down();
  await o.page.clock.runFor(100);
  await o.page.waitForTimeout(400);
  await shot(o.page, "controls-thumbs");
  await o.page.mouse.up();
  await o.close();
}

if (want("stick")) {
  const o = await open({ drive: oracle });
  await stepTo(o.page, 120);
  await shot(o.page, "grid");
  await stepTo(o.page, 330 + 60 * 4);
  await shot(o.page, "controls-stick");
  await o.close();
}
