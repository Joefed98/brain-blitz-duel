/**
 * Review shots of Cue Ball poolRev 6 and later (the signed Sports redesign, gallery #715 round 3, Dec 2026; a design tool,
 * not a check), on the stamp rooms deal (POOL_REV: poolRev 7 since 19 Dec 2026). A practice round at each size, in 3D (the
 * 3D switch on through `window.__DUELZ_3D__`, the full tier) and in 2D (the fallback), warped (src/lib/arcade/devWarp.ts,
 * development only) into the dealt layout's proven witness run (scripts/fixtures/pool-witness-v8.json, whose runs poolRev 9 and 10 play the same, played at
 * a person's pace as scripts/pool-bank-v6.ts plays it):
 *
 *   intro      the round's intro before Ready (the level's line);
 *   aim        aiming the witness's first shot from the third on that is played up the table from below the far quarter, clear of the side cushions (as
 *              the mockup's aim frame: the 3D cue towards the player), else the third, the power bar held at about
 *              62 % (the cue, the line to the first ball and its ghost ball, the zone, the set chip, SHOT, POWER and
 *              the spin ball);
 *   foul-bNN   a burst across a foul: the witness to its third shot, then the cue ball sent at one of their balls;
 *   pos-bNN    a burst across the witness's first shot that earns Position (POT!, POSITION!);
 *   win-bNN    a burst across the last shot (the black): the replay, SLOW-MO, CLEARED!, RACK 7 OF 7, RUN BANKED;
 *   loss-bNN   a burst across the buzzer with balls left: the dimming, TIME · n LEFT, RUN BANKED.
 *
 * It prints the arena slot and the world box it measured (three-pool-check's FRAMES).
 *
 *   bun scripts/shots/pool-v6-shots.ts --url=http://127.0.0.1:5241 [--out=…] [--sizes=390x844,375x667]
 *       [--modes=3d,2d] [--level=easy|normal|hard|expert] [--scenes=intro,aim,foul,pos,win,loss]
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { POOL_AIM, POOL_BLACK, POOL_CUE, POOL_INPUT_SHOT, POOL_MID_Y, poolIsSpot, POOL_REV, poolGameFor, poolIsStripe, type PoolState } from "../../src/lib/arcade/pool";
import { decodeSportsRun } from "../../src/lib/arcade/sportsKit";
import { POOL_HUMAN_WAIT } from "../pool-bank-v6";

const opt = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const ORIGIN = (opt("url") ?? "http://127.0.0.1:5241").replace(/\/$/, "");
const OUT = opt("out") ?? "/tmp/claude-0/s/432603943002/scratchpad/praw";
const SIZES = (opt("sizes") ?? "390x844,375x667").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const MODES = (opt("modes") ?? "3d,2d").split(",");
const LEVEL = (opt("level") ?? "normal") as "easy" | "normal" | "hard" | "expert";
const SCENES = (opt("scenes") ?? "intro,aim,foul,pos,win,loss").split(",");
mkdirSync(OUT, { recursive: true });
const WITNESS = JSON.parse(readFileSync("scripts/fixtures/pool-witness-v8.json", "utf8")) as Record<string, string>;

interface Deal {
  seed: number;
}

/** The server functions' wire format (seroval JSON) as plain data. */
function fromWire(node: unknown): unknown {
  if (!node || typeof node !== "object") return node;
  const n = node as { t: number; s?: unknown; p?: { k: string[]; v: unknown[] }; a?: unknown[] };
  if (n.t === 0 || n.t === 1) return n.s;
  if (n.t === 9) return (n.a ?? []).map(fromWire);
  if (n.t === 10 || n.t === 11) return Object.fromEntries((n.p?.k ?? []).map((k, i) => [k, fromWire(n.p!.v[i])]));
  return null;
}

function findDeal(node: unknown): Deal | null {
  if (!node || typeof node !== "object") return null;
  const o = node as Record<string, unknown>;
  if (o.type === "pool" && o.poolRev === POOL_REV && typeof o.seed === "number") return { seed: o.seed };
  for (const v of Object.values(o)) {
    const d = findDeal(v);
    if (d) return d;
  }
  return null;
}

type Kind = "witness" | "foul" | "loss";

/** The witness on the deal (or a foul at its third shot, or a run that stops shooting after four), with its marks. */
function runOf(deal: Deal, kind: Kind) {
  const level = LEVEL === "normal" ? null : LEVEL;
  const game = poolGameFor(POOL_REV, undefined, level);
  const raw = WITNESS[String(deal.seed)];
  if (!raw) throw new Error(`no witness for ${deal.seed}`);
  const shots = decodeSportsRun(raw, 99999).events;
  const events: ArcadeInputEvent[] = [];
  const marks = { shot3: 0, aim: 0, foul: 0, pos: 0, last: 0, over: 0 };
  let s: PoolState = game.init(deal.seed);
  let next = 0;
  let still = 0;
  let positions = 0;
  let lastShot = 0;
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    still = s.phase === POOL_AIM ? still + 1 : 0;
    if (s.phase === POOL_AIM && still > POOL_HUMAN_WAIT) {
      if (next === 2 && !marks.shot3) marks.shot3 = t;
      if (next >= 2 && next < shots.length && !marks.aim) {
        // The stage's first aim (src/puzzles/pool.tsx defaultAim): at the nearest spot (the black once they are down).
        const cue = s.balls.find((b) => b.id === POOL_CUE && !b.down);
        const spotsUp = s.balls.some((b) => !b.down && poolIsSpot(b.id));
        let to: { x: number; y: number } | null = null;
        for (const b of s.balls)
          if (cue && !b.down && (spotsUp ? poolIsSpot(b.id) : b.id === POOL_BLACK) && (!to || Math.hypot(b.x - cue.x, b.y - cue.y) < Math.hypot(to.x - cue.x, to.y - cue.y))) to = b;
        if (cue && to && cue.x / 256 > 90 && cue.x / 256 < 300 && cue.y / 256 > POOL_MID_Y - 60 && (to.y - cue.y) / 256 < -50 && Math.abs(to.x - cue.x) < Math.abs(to.y - cue.y)) marks.aim = t;
      }
      if (kind === "foul" && next === 2) {
        // The cue ball straight at their nearest ball: a foul (their ball first).
        const cue = s.balls.find((b) => b.id === POOL_CUE && !b.down)!;
        let best = s.balls.find((b) => !b.down && poolIsStripe(b.id))!;
        for (const b of s.balls) if (!b.down && poolIsStripe(b.id) && Math.hypot(b.x - cue.x, b.y - cue.y) < Math.hypot(best.x - cue.x, best.y - cue.y)) best = b;
        const ang = Math.atan2(best.y - cue.y, best.x - cue.x);
        recordInput(events, { t, k: POOL_INPUT_SHOT, a: Math.round(Math.cos(ang) * 4096), b: Math.round(Math.sin(ang) * 4096), c: 420, d: 20100 }, game.inputRanges);
        marks.foul = t;
        next = 99;
      } else if (next < shots.length && !(kind === "loss" && next >= 4)) {
        const sh = shots[next++]!;
        recordInput(events, { t, k: POOL_INPUT_SHOT, a: sh.a, b: sh.b, c: sh.c, d: sh.d }, game.inputRanges);
        lastShot = t;
      }
      still = 0;
    }
    const prev = positions;
    s = game.step(s, events.find((e) => e.t === t) ?? null);
    positions = s.positions ?? 0;
    if (positions > prev && !marks.pos) marks.pos = lastShot;
  }
  marks.last = lastShot;
  marks.over = s.tick;
  return { events, marks, score: game.score(s) };
}

async function open(w: number, h: number, mode: string, warpOf: (deal: Deal) => { tick: number; events: ArcadeInputEvent[] } | null, clickReady: boolean, virtual = false) {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await context.addInitScript(`try { localStorage.setItem("duelz-levels:v1", JSON.stringify({ catalogue: ${JSON.stringify(LEVEL)}, games: {} })); } catch {}`);
  if (mode === "3d") await context.addInitScript(`window.__DUELZ_3D__ = ["pool"]; window.__DUELZ_3D_FULL__ = true; window.__duelzEffects = "full";`);
  else await context.addInitScript(`window.__DUELZ_3D__ = []; window.__duelzEffects = "full";`);
  const page = await context.newPage();
  // The bursts run on Playwright's virtual clock (as minigolf-v5-shots' start strip): paused at Ready and stepped, so
  // each frame is the moment it names however long software GL takes to draw it (in real time a 3D frame can take
  // seconds, the sim falls behind its catch-up cap and the round's own time-out ends the run first).
  if (virtual) await page.clock.install({ time: new Date() });
  let deal: Deal | null = null;
  page.on("response", async (res) => {
    if (!/_serverFn/.test(res.url()) || deal) return;
    const body = await res.text().catch(() => "");
    if (!body.includes("poolRev")) return;
    try {
      deal = findDeal(fromWire(JSON.parse(body)));
    } catch {
      /* not a plain reply */
    }
  });
  await page.goto(`${ORIGIN}/practice?game=pool`, { waitUntil: "domcontentloaded", timeout: 180_000 });
  const ready = page.getByRole("button", { name: /^Ready/ }).first();
  await ready.waitFor({ timeout: 300_000 });
  for (let i = 0; i < 300 && !deal; i++) await page.waitForTimeout(100);
  if (!deal) throw new Error(`no poolRev ${POOL_REV} deal read from the practice round`);
  const warp = warpOf(deal);
  if (warp) await page.evaluate(([wp, seed]) => ((window as unknown as { __duelzArcadeWarp: unknown }).__duelzArcadeWarp = { game: "pool", seed, tick: wp.tick, events: wp.events }), [warp, (deal as Deal).seed] as const);
  if (virtual) {
    const now = await page.evaluate(() => Date.now());
    await page.clock.pauseAt(now + 3000);
  }
  if (clickReady) {
    await ready.click();
    if (virtual) return { browser, page, deal: deal as Deal };
    await page.locator("[data-game-stage]").first().waitFor({ timeout: 120_000 });
  }
  return { browser, page, deal: deal as Deal };
}

async function scene(name: string, w: number, h: number, mode: string): Promise<void> {
  const shot = (page: Page, tag: string) => page.screenshot({ path: join(OUT, `pool-${mode}-${LEVEL}-${w}x${h}-${tag}.png`), timeout: 180_000 });
  let plan: ReturnType<typeof runOf> | null = null;
  const warpOf = (deal: Deal) => {
    if (name === "intro") return null;
    plan = runOf(deal, name === "foul" ? "foul" : name === "loss" ? "loss" : "witness");
    const p = plan;
    const at = (tick: number) => ({ tick, events: p.events.filter((e) => e.t <= tick) });
    if (name === "aim") {
      console.log(p.marks.aim ? "aim: a shot up the table" : "aim: no shot up the table on this deal, the third");
      return at((p.marks.aim || p.marks.shot3) - 1);
    }
    // Each burst warps to the tick its shot is struck (the stage plays on from there with no further input).
    if (name === "foul") return at(p.marks.foul);
    if (name === "pos") return at(p.marks.pos);
    if (name === "win") return at(p.marks.last);
    return at(Math.max(1, 5400 - 150));
  };
  const burst = name !== "intro" && name !== "aim";
  const { browser, page } = await open(w, h, mode, warpOf, name !== "intro", burst);
  const p = plan as ReturnType<typeof runOf> | null;
  if (name === "intro") {
    await page.waitForTimeout(1500);
    await shot(page, "intro");
  } else if (name === "aim") {
    await page.waitForTimeout(mode === "3d" ? 9000 : 6000);
    const slot = await page.evaluate(() => {
      const s = document.querySelector("[data-arena-slot]")?.getBoundingClientRect();
      const a = document.querySelector("[data-game-arena] canvas[role=img]")?.getBoundingClientRect();
      return s && a ? { slot: [Math.round(s.width), Math.round(s.height)], box: [Math.round(a.left - s.left), Math.round(a.top - s.top), Math.round(a.width), Math.round(a.height)] } : null;
    });
    console.log(`${w}x${h} slot ${JSON.stringify(slot)}`);
    // Hold the power bar at about 62 %.
    const bar = (await page.locator("[data-game-controls=power] canvas").first().boundingBox())!;
    const y = bar.y + bar.height / 2;
    await page.mouse.move(bar.x + 20, y);
    await page.mouse.down();
    const to = bar.x + 20 + bar.width * 0.85 * 0.62;
    for (let n = 1; n <= 8; n++) {
      await page.mouse.move(bar.x + 20 + ((to - bar.x - 20) * n) / 8, y);
      await page.waitForTimeout(40);
    }
    await page.waitForTimeout(900);
    await shot(page, "aim");
    // Let go well short of a shot (drag back to the start: a cancel).
    await page.mouse.move(bar.x + 20, y);
    await page.mouse.up();
  } else {
    // From Ready, every 200 ms of the virtual clock (the countdown, then the shot), after a real wait for the view to load
    // (the paused clock holds the stage meanwhile). Each step jumps the clock (one drawn frame, 12 ticks: the stage's
    // catch-up cap), so a software-GL frame is drawn once a step rather than every 16 ms of it.
    await page.waitForTimeout(mode === "3d" ? 8000 : 3000);
    const n = (name === "win" ? 45 : name === "loss" ? 45 : 30) + 15;
    for (let i = 0; i < n; i++) {
      await page.clock.fastForward(200);
      await page.waitForTimeout(mode === "3d" ? 400 : 100);
      await shot(page, `${name}-b${String(i).padStart(2, "0")}`);
    }
  }
  await browser.close();
  console.log(`${mode} ${LEVEL} ${w}x${h} ${name}${p ? `: run scores ${p.score}` : ""}`);
}

for (const mode of MODES) for (const [w, h] of SIZES) for (const name of SCENES) await scene(name, w, h, mode);
