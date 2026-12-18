/**
 * Review shots of Curl Champ curlRev 5 (the signed Sports redesign, gallery #715 round 3, Dec 2026; a design tool, not
 * a check). A practice round at each size, in 3D (the 3D switch on through `window.__DUELZ_3D__`, the full tier) and in
 * 2D (the fallback), warped (src/lib/arcade/devWarp.ts, development only) into the dealt seed's proven witness run
 * (scripts/fixtures/curling-witness-v5.json and -levels-v5.json) at the moment each frame needs:
 *
 *   aim       before your fifth stone: the target set in the house view, the power bar set in its HOUSE zone;
 *   throw-N   after Throw, N ms (the Captain's slide, the release, the camera easing in behind the stone, the cut);
 *   slide-N   the aim, then N ms after Throw on a paused virtual clock (the Captain's slide and release, the cut);
 *   sweep     your stone running with taps on the ice (the ripples and the CARRY chip);
 *   red-bN    the red team's turn (a burst): its path shown first, then the red sliding, then at rest;
 *   win-bNN   (a burst from the stage's start) the witness's last stone settling: the house lit gold, SHOT!, the END chip, then RUN BANKED;
 *   loss-bNN  (a burst) every stone drawn to the house's near side 1.5 m out: the reds holding shot ringed red, your stones dimmed, then RUN BANKED.
 *
 *   bun scripts/shots/curling-v5-shots.ts --url=http://127.0.0.1:5191 [--out=…] [--sizes=390x844,375x667]
 *       [--modes=3d,2d] [--level=easy|normal|hard|expert] [--scenes=aim,sweep,red,win,loss] [--slide-ms=100,500,…]
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { curlRedThrow, CURL_AIM, CURL_INPUT_THROW, CURL_OPP_SHOW, CURL_TRAVEL, CURLING_W, curlingGameFor, curlingWorldHFor, type CurlingState } from "../../src/lib/arcade/curling";
import { CURL_INSET_V5, CURL_METER_V5, curlMeterY } from "../../src/lib/arcade/curling.renderer";
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";

const opt = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const ORIGIN = (opt("url") ?? "http://127.0.0.1:5191").replace(/\/$/, "");
const OUT = opt("out") ?? "screenshots/sports-build-dec-2026/curling/raw";
const SIZES = (opt("sizes") ?? "390x844,375x667").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const MODES = (opt("modes") ?? "3d,2d").split(",");
const LEVEL = opt("level") ?? "normal";
const SCENES = (opt("scenes") ?? "aim,sweep,red,win,loss").split(",");
/** The slide strip's moments (ms after Throw): the mockup strip's, or `--slide-ms=…` (e.g. the release window's). */
const SLIDE_MS = (opt("slide-ms") ?? "100,500,900,1400,2200,4600").split(",").map(Number);
mkdirSync(OUT, { recursive: true });

const WORLD_H = curlingWorldHFor(5);
/** The loss scene's spots (cm from the button, + toward the thrower): 1.5 m out on the house's near side. */
const LOSS_SPOTS = [-75, 75, -55, 55, -35, 35, -15, 15].map((deg) => [Math.round(150 * Math.sin((deg * Math.PI) / 180)), Math.round(150 * Math.cos((deg * Math.PI) / 180))] as const);
type Throw = { sx: number; bx: number; by: number; w: number; turn: number };
const witnesses = (() => {
  const map = new Map<number, Throw[]>();
  const add = (list: { seed: number; throws: number[][] }[]) => {
    for (const w of list) map.set(w.seed, w.throws.map((t) => ({ sx: t[0]!, bx: t[1]!, by: t[2]!, w: t[3]!, turn: t[4]! })));
  };
  add(JSON.parse(readFileSync("scripts/fixtures/curling-witness-v5.json", "utf8")));
  const levels = JSON.parse(readFileSync("scripts/fixtures/curling-witness-levels-v5.json", "utf8")) as Record<string, { seed: number; throws: number[][] }[]>;
  for (const l of ["easy", "hard", "expert"]) add(levels[l] ?? []);
  return map;
})();

/** A run of `throws` on the seed: every throw on the first tick the sim waits for it. Marks the ticks each frame needs. */
function runOf(seed: number, level: string, throws: Throw[]) {
  const game = curlingGameFor(5, level === "normal" ? undefined : level);
  let s: CurlingState = game.init(seed);
  const events: ArcadeInputEvent[] = [];
  const marks = { aim: [] as number[], redShow: [] as number[], settleBefore: [] as number[], over: 0 };
  let k = 0;
  let prev = s;
  while (!game.isOver(s)) {
    let ev: ArcadeInputEvent | null = null;
    if (s.phase === CURL_AIM && k < throws.length) {
      marks.aim.push(s.tick);
      const t = throws[k++]!;
      ev = { t: s.tick + 1, k: CURL_INPUT_THROW, a: t.bx, b: t.by, c: t.w * 2 + t.turn, d: t.sx };
      events.push(ev);
    }
    prev = s;
    s = game.step(s, ev);
    if (s.phase === CURL_OPP_SHOW && prev.phase !== CURL_OPP_SHOW) marks.redShow.push(s.tick);
    if (prev.phase === CURL_TRAVEL && s.phase !== CURL_TRAVEL) marks.settleBefore.push(prev.tick);
  }
  marks.over = s.tick;
  return { events, marks, score: game.score(s), game };
}

async function mapper(page: Page) {
  const box = (await page.locator("[data-game-arena] canvas[role=img]").first().boundingBox())!;
  const k = Math.min(box.width / CURLING_W, box.height / WORLD_H);
  return (x: number, y: number) => ({ x: box.x + x * k, y: box.y + y * k });
}

async function open(w: number, h: number, mode: string, seedOf: (seed: number) => { tick: number; events: ArcadeInputEvent[] } | null, settle = 4600, virtual = false) {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await context.addInitScript(`try { localStorage.setItem("duelz-levels:v1", JSON.stringify({ catalogue: ${JSON.stringify(LEVEL)}, games: {} })); } catch {}`);
  if (mode === "3d") await context.addInitScript(`window.__DUELZ_3D__ = ["curling"]; window.__DUELZ_3D_FULL__ = true; window.__duelzEffects = "full";`);
  else await context.addInitScript(`window.__DUELZ_3D__ = []; window.__duelzEffects = "full";`);
  const page = await context.newPage();
  // The slide strip runs on Playwright's virtual clock (as three-tilt-shots): paused at Ready and stepped, so each frame
  // is the moment it names however long software GL takes to draw it.
  if (virtual) await page.clock.install({ time: new Date() });
  let seed = 0;
  page.on("response", async (res) => {
    if (!/_serverFn/.test(res.url()) || seed) return;
    const body = await res.text().catch(() => "");
    const m = body.includes('"curlRev"') ? /"s":(\d{4,})/.exec(body) : null;
    if (m) seed = Number(m[1]);
  });
  await page.goto(`${ORIGIN}/practice?game=curling`, { waitUntil: "domcontentloaded", timeout: 180_000 });
  const ready = page.getByRole("button", { name: /^Ready/ }).first();
  await ready.waitFor({ timeout: 120_000 });
  for (let i = 0; i < 300 && !seed; i++) await page.waitForTimeout(100);
  if (!seed) throw new Error("no seed read from the practice deal");
  const warp = seedOf(seed);
  if (warp) await page.evaluate((wp) => ((window as unknown as { __duelzArcadeWarp: unknown }).__duelzArcadeWarp = { game: "curling", seed: wp.seed, tick: wp.tick, events: wp.events }), { seed, ...warp });
  if (virtual) {
    const now = await page.evaluate(() => Date.now());
    await page.clock.pauseAt(now + 3000);
  }
  await ready.click();
  if (virtual) {
    for (let ms = 0; ms < settle; ms += 100) {
      await page.clock.runFor(100);
      await page.waitForTimeout(40);
    }
    if (mode === "3d") await page.waitForFunction(() => !!document.querySelector("canvas[data-three-shown]"), null, { timeout: 120_000 });
    await page.clock.runFor(200);
    await page.waitForTimeout(300);
  }
  await page.locator("[data-game-stage]").first().waitFor({ timeout: 30_000 });
  if (!virtual) await page.waitForTimeout(settle);
  return { browser, page, seed };
}

async function scene(name: string, w: number, h: number, mode: string): Promise<void> {
  const shot = (page: Page, tag: string) => page.screenshot({ path: join(OUT, `curling-${mode}-${LEVEL}-${w}x${h}-${tag}.png`) });
  let plan: ReturnType<typeof runOf> | null = null;
  const pick = (seed: number) => {
    const throws = witnesses.get(seed);
    if (!throws) throw new Error(`no witness for seed ${seed}`);
    // The loss: every stone drawn to the front of the house 1.5 m out (past the count line, short of the reds), outer
    // spots first, so the reds keep shot and your stones sit in the house, dimmed.
    if (name === "loss")
      plan = runOf(seed, LEVEL, LOSS_SPOTS.map(([x, y]) => {
        const [sx, bx, by, w] = curlRedThrow(x, y, 0);
        return { sx, bx, by, w, turn: 0 };
      }));
    else plan = runOf(seed, LEVEL, throws);
    const p = plan;
    if (name === "aim" || name === "sweep" || name === "slide") {
      const tick = p.marks.aim[4]!;
      return { tick, events: p.events.filter((e) => e.t <= tick) };
    }
    if (name === "red") {
      const first = p.marks.redShow.find((t) => t > (p.marks.aim[0] ?? 0)) ?? p.marks.redShow[0]!;
      const tick = first - 10;
      return { tick, events: p.events.filter((e) => e.t <= tick) };
    }
    // win / loss: just before the last stone (or the last red) comes to rest.
    const tick = Math.max(1, (p.marks.settleBefore[p.marks.settleBefore.length - 1] ?? p.marks.over) - 150);
    return { tick, events: p.events.filter((e) => e.t <= tick) };
  };
  const burst = name === "win" || name === "loss" || name === "red";
  const virtual = name === "slide";
  const { browser, page, seed } = await open(w, h, mode, pick, burst ? 0 : 4600, virtual);
  const at = burst ? null! : await mapper(page);
  const p = plan as ReturnType<typeof runOf> | null;
  if (name === "slide") {
    // The aim as below, every wait a step of the paused clock; then the frames at the mockup strip's times.
    const t = witnesses.get(seed)![4]!;
    const i = CURL_INSET_V5;
    const step = async (ms: number) => {
      await page.clock.runFor(ms);
      await page.waitForTimeout(150);
    };
    const target = at(i.x + i.w / 2 + t.bx * i.scale, i.y + i.h / 2 + t.by * i.scale);
    await page.mouse.click(target.x, target.y);
    await step(100);
    if (t.turn === 1) await page.getByRole("button", { name: "Out-turn" }).click();
    await step(100);
    const bar = at(CURL_METER_V5.x + CURL_METER_V5.w / 2, curlMeterY(t.w, CURL_METER_V5));
    await page.mouse.click(bar.x, bar.y);
    await step(500);
    await page.getByRole("button", { name: "Throw" }).click();
    let at0 = 0;
    for (const ms of SLIDE_MS) {
      await page.clock.runFor(ms - at0);
      at0 = ms;
      await page.waitForTimeout(600);
      await shot(page, `slide-${ms}`);
    }
  } else if (name === "aim" || name === "sweep") {
    const t = witnesses.get(seed)![4]!;
    const i = CURL_INSET_V5;
    const target = at(i.x + i.w / 2 + t.bx * i.scale, i.y + i.h / 2 + t.by * i.scale);
    await page.mouse.click(target.x, target.y);
    if (t.turn === 1) await page.getByRole("button", { name: "Out-turn" }).click();
    // The sweep scene throws a light draw (a long run to tap through).
    const bar = at(CURL_METER_V5.x + CURL_METER_V5.w / 2, curlMeterY(name === "sweep" ? 285 : t.w, CURL_METER_V5));
    await page.mouse.click(bar.x, bar.y);
    await page.waitForTimeout(900);
    if (name === "aim") await shot(page, "aim");
    if (name === "aim") {
      // Real time (Playwright's virtual clock does not hold the arena's loop): each 3D shot in software GL takes about a
      // second, so a frame lands later than its name says; the strip asks for the mockup strip's times.
      await page.getByRole("button", { name: "Throw" }).click();
      const t0 = Date.now();
      for (const ms of [100, 500, 900, 1400, 2200, 4600]) {
        await page.waitForTimeout(Math.max(0, ms - (Date.now() - t0)));
        await shot(page, `throw-${ms}`);
      }
    } else {
      // The stone under way on the throw camera, then fast taps just ahead of it.
      await page.getByRole("button", { name: "Throw" }).click();
      await page.waitForTimeout(700);
      const ice = at(CURLING_W / 2, WORLD_H * 0.5);
      for (let n = 0; n < 8; n++) {
        await page.mouse.click(ice.x + ((n % 3) - 1) * 14, ice.y - (n % 2) * 16);
        await page.waitForTimeout(60);
      }
      await shot(page, "sweep");
    }
  } else if (name === "red") {
    // From the stage's start (real time): the red's path shown, the red sliding, the red at rest.
    // A burst as fast as the shots go (the path shows 1 s, the red slides in about another): picked from.
    for (let n = 0; n < 8; n++) await shot(page, `red-b${n}`);
  } else {
    // The finish: a burst from the stage's start (the countdown, the last stone settling, the finish's hold), picked from.
    const t0 = Date.now();
    for (let n = 0; n < 36; n++) {
      await page.waitForTimeout(Math.max(0, n * 250 - (Date.now() - t0)));
      await shot(page, `${name}-b${String(n).padStart(2, "0")}`);
    }
  }
  await browser.close();
  console.log(`${mode} ${LEVEL} ${w}x${h} ${name}: seed ${seed}${p ? `, run scores ${p.score}` : ""}`);
}

for (const mode of MODES) for (const [w, h] of SIZES) for (const name of SCENES) await scene(name, w, h, mode);
