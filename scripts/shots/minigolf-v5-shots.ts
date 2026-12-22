/**
 * Review shots of Crazy Golf golfRev 5 (the signed Sports redesign, gallery #715 round 3, Dec 2026; a design tool, not
 * a check). A practice round at each size, in 3D (the 3D switch on through `window.__DUELZ_3D__`, the full tier) and in
 * 2D (the fallback), warped (src/lib/arcade/devWarp.ts, development only) into the dealt course's proven witness run
 * (scripts/fixtures/minigolf-holes-witness-v5.json, played as scripts/minigolf-holes-bank-v5.ts plays it):
 *
 *   start-vNN  from Ready on a fresh run, every 250 ms of a paused virtual clock: the countdown, the hole-start plan alone, the plan shrinking into the button;
 *   aim        at the tee once the hole-start plan has shrunk, a putt drawn back and held (the dots to the first bounce, the meter);
 *   chip       the same with Chip chosen (the arc, its shadows and the gold landing ring);
 *   map        mid-hole 1 after the first stroke, the map button tapped (the plan over the dimmed view, the cross, stroke 1's line);
 *   card-bNN   a burst across the end of hole 1 (IN!, the score card between holes, the next hole's plan);
 *   pad-bNN    a burst across the course's first chip onto a landing pad (the signature: a shortcut or a stop);
 *   win-bNN    a burst across the last hole's last putt: IN!, the chip, then RUN BANKED;
 *   loss-bNN   a burst across the last hole run out on feather putts: the ball greys, STROKE LIMIT, then RUN BANKED.
 *
 *   bun scripts/shots/minigolf-v5-shots.ts --url=http://127.0.0.1:5191 [--out=…] [--sizes=390x844,375x667]
 *       [--modes=3d,2d] [--level=easy|normal|hard|expert] [--scenes=start,aim,chip,map,card,pad,win,loss]
 */
import { mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Page } from "playwright";
import { recordInput, type ArcadeInputEvent } from "../../src/lib/arcade/engine";
import { MG_AIM, MG_INPUT_PUTT, mgStrokeLimit, MINIGOLF_REV_SIG, MINIGOLF_W, minigolfGameFor, type MinigolfState } from "../../src/lib/arcade/minigolf";
import { MG_PAD_SPRING } from "../../src/lib/arcade/minigolfHolesV5";
import { MG5_MAP_BTN, MG5_VIEW_H } from "../../src/lib/arcade/minigolfV5.renderer";
import { playCourseV5, WITNESS_FILE_V5 } from "../minigolf-holes-bank-v5";
import type { WitnessFile } from "../minigolf-holes-bank";

const opt = (n: string) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const ORIGIN = (opt("url") ?? "http://127.0.0.1:5191").replace(/\/$/, "");
const OUT = opt("out") ?? "screenshots/sports-build-dec-2026/minigolf/raw";
const SIZES = (opt("sizes") ?? "390x844,375x667").split(",").map((s) => s.split("x").map(Number) as [number, number]);
const MODES = (opt("modes") ?? "3d,2d").split(",");
const LEVEL = (opt("level") ?? "normal") as "easy" | "normal" | "hard" | "expert";
const SCENES = (opt("scenes") ?? "start,aim,chip,map,card,pad,win,loss").split(",");
mkdirSync(OUT, { recursive: true });
const WITNESS = JSON.parse(readFileSync(WITNESS_FILE_V5, "utf8")) as WitnessFile;

interface Deal {
  holes: number[];
  pars: number[];
  level: typeof LEVEL;
}

/** The server functions' wire format (seroval JSON) as plain data: objects, arrays, strings, numbers (enough for a deal). */
function fromWire(node: unknown): unknown {
  if (!node || typeof node !== "object") return node;
  const n = node as { t: number; s?: unknown; p?: { k: string[]; v: unknown[] }; a?: unknown[] };
  if (n.t === 0 || n.t === 1) return n.s;
  if (n.t === 9) return (n.a ?? []).map(fromWire);
  if (n.t === 10 || n.t === 11) return Object.fromEntries((n.p?.k ?? []).map((k, i) => [k, fromWire(n.p!.v[i])]));
  return null;
}

/** The first object in a server reply that carries golfRev 5. */
function findDeal(node: unknown): Deal | null {
  if (!node || typeof node !== "object") return null;
  const o = node as Record<string, unknown>;
  if (o.golfRev === MINIGOLF_REV_SIG && Array.isArray(o.holes) && Array.isArray(o.pars)) return { holes: o.holes as number[], pars: o.pars as number[], level: ((o.level as string) ?? "normal") as typeof LEVEL };
  for (const v of Object.values(o)) {
    const d = findDeal(v);
    if (d) return d;
  }
  return null;
}

/**
 * The proven run on the deal, and the ticks each scene needs. With `lose`, the last hole is played as the mockup's loss
 * (Joe's review of #764): the witness's strokes but its holing putt, feather putts up to the stroke limit, then the
 * holing putt played short (its power cut until it stops short of the cup), so the ball comes to rest near the flag.
 */
function runOf(deal: Deal, lose: boolean) {
  if (!lose) return runOnce(deal, 0);
  // The cut that leaves the ball nearest the cup without holing it.
  let best: ReturnType<typeof runOnce> | null = null;
  for (let cut = 0.95; cut > 0.25; cut -= 0.05) {
    const r = runOnce(deal, cut);
    if (r.lostShort && (!best || r.short < best.short)) best = r;
  }
  return best ?? runOnce(deal, -1);
}

function runOnce(deal: Deal, cut: number) {
  const lose = cut !== 0;
  const game = minigolfGameFor(deal.pars, MINIGOLF_REV_SIG, { holes: deal.holes, level: deal.level });
  const proven = playCourseV5(deal.holes, deal.pars, deal.level, WITNESS);
  const byTick = new Map(proven.events.map((e) => [e.t, e]));
  // The witness's strokes on the last hole, in order.
  const lastHole: ArcadeInputEvent[] = [];
  {
    let w: MinigolfState = game.init(1);
    while (!game.isOver(w)) {
      const ev = byTick.get(w.tick + 1) ?? null;
      if (ev && w.hole === deal.holes.length - 1) lastHole.push(ev);
      w = game.step(w, ev);
    }
  }
  let played = 0;
  const events: ArcadeInputEvent[] = [];
  const marks = { aim2: 0, hole1Shot: 0, lastShot: 0, padShot: 0, over: 0 };
  let lastEv = 0;
  let s: MinigolfState = game.init(1);
  let aimCount = 0;
  let spring = false;
  while (!game.isOver(s)) {
    const t = s.tick + 1;
    let ev: ArcadeInputEvent | null = null;
    if (lose && s.hole === deal.holes.length - 1) {
      if (s.phase === MG_AIM && s.tick % 20 === 0) {
        const last = s.strokes === mgStrokeLimit(MINIGOLF_REV_SIG, deal.pars[s.hole]!, deal.level) - 1;
        const w = lastHole[played];
        if (cut < 0 || !w) {
          // Feather putts; the last a slow roll of about 3 s (the burst warps to it: the 3D view is up before the end).
          recordInput(events, { t, k: MG_INPUT_PUTT, a: 4096, b: 0, c: last ? 140 : 1, d: 0 }, game.inputRanges);
        } else if (played < lastHole.length - 1) {
          recordInput(events, { ...w, t }, game.inputRanges);
          played++;
        } else if (!last) {
          recordInput(events, { t, k: MG_INPUT_PUTT, a: 4096, b: 0, c: 1, d: 0 }, game.inputRanges);
        } else {
          recordInput(events, { ...w, t, c: Math.max(1, Math.round(w.c * cut)) }, game.inputRanges);
        }
        ev = events[events.length - 1]!;
        marks.lastShot = t;
      }
    } else if (byTick.has(t)) {
      ev = byTick.get(t)!;
      events.push(ev);
      if (s.hole === deal.holes.length - 1) marks.lastShot = t;
    }
    if (ev) {
      lastEv = t;
      if (s.hole === 0) marks.hole1Shot = t;
    }
    const prev = s;
    s = game.step(s, ev);
    if (prev.phase !== MG_AIM && s.phase === MG_AIM && s.hole === 0) aimCount++;
    if (s.hole === 0 && s.phase === MG_AIM && aimCount === 1 && !marks.aim2) marks.aim2 = s.tick;
    // The first pad landing (a spring's if there is one): the chip that made it.
    const landed = (s.padTick ?? 0) === s.tick && (s.padKind ?? 0) > 0;
    if (landed && (!marks.padShot || (s.padKind === MG_PAD_SPRING && !spring))) {
      marks.padShot = lastEv;
      spring = s.padKind === MG_PAD_SPRING;
    }
  }
  marks.over = s.tick;
  const h = s.course[deal.holes.length - 1]!;
  const short = Math.hypot(s.x - h.cup.x, s.y - h.cup.y) / 256;
  const lostShort = lose && s.holed[deal.holes.length - 1] !== 1 && short > 12;
  return { events, marks, score: game.score(s), lostShort, short };
}

async function mapper(page: Page) {
  const box = (await page.locator("[data-game-arena] canvas[role=img]").first().boundingBox())!;
  const k = Math.min(box.width / MINIGOLF_W, box.height / MG5_VIEW_H);
  return (x: number, y: number) => ({ x: box.x + x * k, y: box.y + y * k });
}

async function open(w: number, h: number, mode: string, warpOf: (deal: Deal) => { tick: number; events: ArcadeInputEvent[] } | null, settle: number, virtual = false) {
  const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  await context.addInitScript(`try { localStorage.setItem("duelz-levels:v1", JSON.stringify({ catalogue: ${JSON.stringify(LEVEL)}, games: {} })); } catch {}`);
  if (mode === "3d") await context.addInitScript(`window.__DUELZ_3D__ = ["minigolf"]; window.__DUELZ_3D_FULL__ = true; window.__duelzEffects = "full";`);
  else await context.addInitScript(`window.__DUELZ_3D__ = []; window.__duelzEffects = "full";`);
  const page = await context.newPage();
  // The start strip runs on Playwright's virtual clock (as curling-v5-shots' slide strip): paused at Ready and stepped,
  // so each frame is the moment it names however long software GL takes to draw it.
  if (virtual) await page.clock.install({ time: new Date() });
  let deal: Deal | null = null;
  page.on("response", async (res) => {
    if (!/_serverFn/.test(res.url()) || deal) return;
    const body = await res.text().catch(() => "");
    if (!body.includes("golfRev")) return;
    try {
      deal = findDeal(fromWire(JSON.parse(body)));
    } catch {
      /* not a plain reply */
    }
  });
  await page.goto(`${ORIGIN}/practice?game=minigolf`, { waitUntil: "domcontentloaded", timeout: 180_000 });
  const ready = page.getByRole("button", { name: /^Ready/ }).first();
  await ready.waitFor({ timeout: 120_000 });
  for (let i = 0; i < 300 && !deal; i++) await page.waitForTimeout(100);
  if (!deal) throw new Error("no golfRev 5 deal read from the practice round");
  const warp = warpOf(deal);
  if (warp) await page.evaluate((wp) => ((window as unknown as { __duelzArcadeWarp: unknown }).__duelzArcadeWarp = { game: "minigolf", seed: 1, tick: wp.tick, events: wp.events }), warp);
  if (virtual) {
    const now = await page.evaluate(() => Date.now());
    await page.clock.pauseAt(now + 3000);
  }
  await ready.click();
  if (virtual) return { browser, page, deal: deal as Deal };
  await page.locator("[data-game-stage]").first().waitFor({ timeout: 30_000 });
  if (settle) await page.waitForTimeout(settle);
  return { browser, page, deal: deal as Deal };
}

async function scene(name: string, w: number, h: number, mode: string): Promise<void> {
  const shot = (page: Page, tag: string) => page.screenshot({ path: join(OUT, `minigolf-${mode}-${LEVEL}-${w}x${h}-${tag}.png`) });
  let plan: ReturnType<typeof runOf> | null = null;
  const warpOf = (deal: Deal) => {
    // The start strip, and the aim and chip frames (the mockup's: at the tee, stroke 1, once the plan has shrunk).
    if (name === "start" || name === "aim" || name === "chip") return null;
    plan = runOf(deal, name === "loss");
    const p = plan;
    const at = (tick: number) => ({ tick, events: p.events.filter((e) => e.t <= tick) });
    if (name === "map") return at(p.marks.aim2);
    // Each burst warps to the tick its stroke is played (the stage plays on from there with no further input).
    if (name === "card") return at(p.marks.hole1Shot);
    if (name === "pad") return at(p.marks.padShot || p.marks.hole1Shot);
    return at(p.marks.lastShot);
  };
  const burst = name !== "aim" && name !== "chip" && name !== "map";
  const virtual = name === "start";
  const { browser, page } = await open(w, h, mode, warpOf, burst ? 0 : name === "map" ? 6000 : 8000, virtual);
  const p = plan as ReturnType<typeof runOf> | null;
  if (!burst) {
    const at = await mapper(page);
    if (name === "chip") await page.locator("[data-game-controls=shot]").getByText("Chip", { exact: true }).click();
    if (name === "map") {
      const b = at(MG5_MAP_BTN.x + MG5_MAP_BTN.w / 2, MG5_MAP_BTN.y + MG5_MAP_BTN.h / 2);
      await page.mouse.click(b.x, b.y);
      await page.waitForTimeout(900);
      await shot(page, "map");
    } else {
      // Drag back from below the ball's spot on screen and hold: the aim, the meter at the pull's power.
      const from = at(MINIGOLF_W / 2, MG5_VIEW_H * 0.62);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      for (let n = 1; n <= 8; n++) {
        await page.mouse.move(from.x - n * 3, from.y + n * 13);
        await page.waitForTimeout(40);
      }
      await page.waitForTimeout(900);
      await shot(page, name);
      await page.mouse.up();
    }
  } else if (virtual) {
    // From Ready, every 250 ms of the virtual clock for 9 s (the countdown, the plan alone, the shrink, the aim).
    for (let i = 0; i < 36; i++) {
      await page.clock.runFor(250);
      await page.waitForTimeout(i === 0 ? 4000 : 250);
      await shot(page, `start-v${String(i).padStart(2, "0")}`);
    }
  } else {
    const n = 40;
    const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      await page.waitForTimeout(Math.max(0, i * 250 - (Date.now() - t0)));
      await shot(page, `${name}-b${String(i).padStart(2, "0")}`);
    }
  }
  await browser.close();
  console.log(`${mode} ${LEVEL} ${w}x${h} ${name}${p ? `: run scores ${p.score}` : ""}`);
}

for (const mode of MODES) for (const [w, h] of SIZES) for (const name of SCENES) await scene(name, w, h, mode);
