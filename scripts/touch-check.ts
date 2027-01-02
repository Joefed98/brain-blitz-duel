/**
 * touch-check (2 Jan 2027, the fault hunt's second lap): a real thumb's touches reach the game. Chromium's own touches, two
 * fingers included, on the real stages and on the shared touch kit; what each one came to is read from the run the stage would
 * send. Input only: what a move does is each game's own check.
 *
 *   bun scripts/touch-check.ts [name…]
 */
import { existsSync } from "node:fs";

import { chromium, type CDPSession, type Page } from "playwright";

import { decodeBlockfallRun } from "../src/lib/duel/blockfall";
import { decodeBreakerRun } from "../src/lib/duel/breaker";
import { decodeBubbleRun } from "../src/lib/duel/bubble";
import { decodeCircuitRun } from "../src/lib/duel/circuit";
import { decodeCrossRun } from "../src/lib/duel/cross";
import { decodeHitmeRun } from "../src/lib/duel/hitme";
import { decodeMatchupRun } from "../src/lib/duel/matchup";
import { decodeNightshiftRun } from "../src/lib/duel/nightshift";
import { decodeMoonRun } from "../src/lib/duel/ricochet";
import { decodeSlipstreamRun } from "../src/lib/duel/slipstream";
import { decodeSnakeRun } from "../src/lib/duel/snake";
import { decodeTightFitRun } from "../src/lib/duel/tightfit";
import { decodeWavefrontRun } from "../src/lib/duel/wavefront";
import { matchupGameFor, matchupHintSwap, MATCHUP_ROWS, MATCHUP_SIZE, MATCHUP_WORLD_H } from "../src/lib/arcade/matchup";
import { matchupCellAtShown } from "../src/lib/arcade/matchup.renderer";
import type { Level } from "../src/lib/levels/levels";
import { BF_INPUT_DROP, BF_INPUT_MOVE } from "../src/lib/arcade/blockfall";
import { SS_INPUT_SWIPE } from "../src/lib/arcade/slipstream";
import { nightshiftGameFor, nsTile, T_FLOOR } from "../src/lib/arcade/nightshift";
import { dealAt } from "./level-tune";

interface Ev { t: number; k: number; a: number; b: number; c: number }
const DECODE: Record<string, (raw: string) => { events: readonly Ev[] }> = {
  blockfall: decodeBlockfallRun, breaker: decodeBreakerRun, bubble: decodeBubbleRun, circuit: decodeCircuitRun, cross: decodeCrossRun, hitme: decodeHitmeRun,
  matchup: decodeMatchupRun, nightshift: decodeNightshiftRun, ricochet: decodeMoonRun, slipstream: decodeSlipstreamRun, snake: decodeSnakeRun, tightfit: decodeTightFitRun, wavefront: decodeWavefrontRun,
};

const only = process.argv.slice(2).filter((a) => !a.startsWith("-"));
const show = process.argv.includes("--show");
let failed = 0;
let passed = 0;
const check = (ok: boolean, what: string, got?: unknown) => {
  if (ok) passed++;
  else failed++;
  if (!ok || show) console.log(`${ok ? "  ok  " : "  FAIL"} ${what}${!ok || show ? ` (${JSON.stringify(got)?.slice(0, 400)})` : ""}`);
};

const built = await Bun.build({
  entrypoints: [new URL("./touch-stage.tsx", import.meta.url).pathname],
  target: "browser",
  format: "esm",
  minify: true,
  define: { "import.meta.env": "{}", "process.env.NODE_ENV": '"production"' },
  external: ["#tanstack*", "tanstack-start-manifest:*", "/*.webp", "/*.png", "/*.woff2", "/*.svg"],
  throw: false,
});
const script = built.outputs.find((o) => o.path.endsWith(".js"));
if (!built.success || !script) throw new Error(built.logs.slice(0, 5).map((l) => l.message).join("\n"));
const code = await script.text();

const CHROMIUM = [process.env["PLAYWRIGHT_CHROMIUM"], "/opt/pw-browsers/chromium", "/usr/bin/chromium"].find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const browser = await chromium.launch({ executablePath: CHROMIUM });
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: "reduce" });
await context.route("**/*", (route) =>
  route.request().url() === "http://localhost:4999/"
    ? route.fulfill({ contentType: "text/html", body: '<meta name="viewport" content="width=device-width"><style>body{margin:0}#root{width:390px;height:700px;display:flex;flex-direction:column}[data-game-arena]{width:390px!important;height:700px!important;flex:none!important}canvas{width:100%;height:100%;display:block}.puzzle-board{touch-action:none;overscroll-behavior:none}</style><div id="root"></div>' })
    : route.abort(),
);

interface Hand {
  page: Page;
  type: string;
  down(id: number, x: number, y: number): Promise<void>;
  move(id: number, x: number, y: number): Promise<void>;
  up(id: number): Promise<void>;
  cancel(): Promise<void>;
  /** The clock on by so many ticks; the kit's boards run on the real one. */
  run(ticks: number): Promise<void>;
  log(): Promise<string[]>;
  events(): Promise<readonly Ev[]>;
}

async function open(page: Page, cdp: CDPSession, type: string, puzzle?: unknown): Promise<Hand> {
  const fingers = new Map<number, { x: number; y: number }>();
  const send = (kind: "touchStart" | "touchMove" | "touchEnd" | "touchCancel") =>
    cdp.send("Input.dispatchTouchEvent", { type: kind, touchPoints: kind === "touchCancel" ? [] : [...fingers].map(([id, p]) => ({ id, ...p })) });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] }).catch(() => undefined);
  await page.evaluate(([w, p]) => window.touchMount(w as string, p as never), [type, puzzle] as const);
  // A game is ready once its loop has run (it says so with its first draft).
  if (puzzle) await page.waitForFunction(() => (window.touchRun(1), Boolean(window.touchAnswer)), null, { polling: 20, timeout: 15_000 });
  else await page.waitForTimeout(30);
  const hand: Hand = {
    page, type,
    async down(id, x, y) { fingers.set(id, { x, y }); await send("touchStart"); },
    async move(id, x, y) { fingers.set(id, { x, y }); await send("touchMove"); },
    // Chromium lifts the fingers a touchEnd lists: one alone, the others left down.
    async up(id) { const p = fingers.get(id)!; fingers.delete(id); await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: fingers.size ? [{ id, ...p }] : [] }); },
    async cancel() { fingers.clear(); await send("touchCancel"); },
    run: (ticks) => page.evaluate((n) => window.touchRun(n), ticks),
    log: () => page.evaluate(() => window.touchLog),
    async events() {
      await page.evaluate(() => window.touchRun(40));
      return DECODE[type]!(await page.evaluate(() => window.touchAnswer)).events;
    },
  };
  return hand;
}

const LIST: [string, (on: (type: string) => Promise<Hand>) => Promise<void>][] = [];
const test = (name: string, fn: (on: (type: string) => Promise<Hand>) => Promise<void>) => void LIST.push([name, fn]);

/* ------------------------------ The shared touch kit ------------------------------ */

test("keys", async (on) => {
  const h = await on("keys");
  const at = async (letter: string) => (await h.page.evaluate((l) => { const b = [...document.querySelectorAll("button")].find((x) => x.textContent?.trim() === l)!.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; }, letter));
  const [q, w, p] = [await at("Q"), await at("W"), await at("P")];
  await h.down(1, q.x, q.y); await h.up(1);
  await h.down(1, w.x, w.y); await h.up(1);
  await h.page.waitForTimeout(60);
  check((await h.log()).join("") === "QW", "a keypad: two taps one after the other are two letters, once each", await h.log());
  await h.down(1, q.x, q.y); await h.down(2, p.x, p.y); await h.up(1); await h.up(2);
  await h.page.waitForTimeout(60);
  check((await h.log()).slice(2).join("") === "QP", "a keypad: two thumbs that overlap are two letters, in the order they landed", await h.log());
});

test("grid", async (on) => {
  let h = await on("grid");
  await h.down(1, 45, 130); await h.down(2, 345, 430); await h.up(1); await h.up(2);
  check((await h.log()).join(" ") === "cell 0 release cell 35 release", "a grid: two quick thumbs are two taps", await h.log());
  h = await on("grid");
  await h.down(1, 45, 130); await h.move(1, 105, 130); await h.down(2, 345, 430); await h.move(1, 165, 130); await h.up(2); await h.move(1, 225, 130); await h.up(1);
  check((await h.log()).join(" ") === "cell 0 cell 1 cell 2 cell 3 release", "a grid: a second finger neither joins nor ends a stroke under way", await h.log());
  h = await on("grid");
  await h.down(1, 45, 130); await h.cancel();
  check((await h.log()).join(" ") === "cell 0 cancel", "a grid: a touch the phone takes is no release", await h.log());
  h = await on("paint");
  await h.down(1, 45, 130); await h.move(1, 345, 130); await h.up(1);
  check((await h.log()).join(" ") === "cell 0 cell 1 cell 2 cell 3 cell 4 cell 5 release", "a grid that is painted: a quick drag reports every square it passed", await h.log());
});

test("pieces", async (on) => {
  let h = await on("pieces");
  await h.down(1, 90, 250); await h.move(1, 90, 350); await h.page.waitForTimeout(40);
  await h.down(2, 290, 250); await h.move(2, 290, 400); await h.up(2); await h.move(1, 90, 400); await h.up(1);
  check((await h.log()).join(" ") === "drop a 0,150", "a held piece: another finger neither moves it nor drops it", await h.log());
  h = await on("pieces");
  await h.down(1, 90, 250); await h.move(1, 90, 350); await h.page.waitForTimeout(40); await h.cancel();
  check((await h.log()).join(" ") === "abandon a", "a held piece: a touch the phone takes puts it back", await h.log());
});

test("swipes", async (on) => {
  const h = await on("swipes");
  await h.down(1, 100, 300); await h.down(2, 300, 300); await h.move(2, 300, 240); await h.up(1); await h.up(2);
  await h.down(1, 100, 300); await h.move(1, 160, 300); await h.up(1);
  check((await h.log()).join("") === "UR", "swipes: the newest finger's is read, and the next one after it", await h.log());
});

/* ------------------------------------ The games ------------------------------------ */

test("ricochet", async (on) => {
  const h = await on("ricochet");
  await h.run(60);
  await h.down(1, 80, 400); await h.run(6); await h.down(2, 310, 400); await h.run(6); await h.up(1); await h.run(6); await h.up(2); await h.run(6);
  const e = await h.events();
  check(e.filter((x) => x.b === 1).length === 2, "Moon Climb: the second thumb's press counts while the first is down", e);
  check(e.at(-1)?.b === -1 && e.length === 3 && e.at(-1)!.t - e[1]!.t >= 10, "Moon Climb: the older thumb's lift lets go of nothing; the newer one's does", e);
});

test("circuit", async (on) => {
  const h = await on("circuit");
  await h.run(30);
  // Two tiles, the second pressed before the first is let go of.
  await h.down(1, 120, 250); await h.run(3); await h.down(2, 200, 330); await h.run(3); await h.up(1); await h.up(2); await h.run(3);
  const e = (await h.events());
  check(e.length === 2, "Circuit Duel: a second thumb's tile turns while the first is down", e);
});

test("nightshift", async (on) => {
  const deal = dealAt("nightshift", "normal", 0) as unknown as { seed: number; shiftRev: number; level?: Level };
  const floor = nightshiftGameFor(deal.level, deal.shiftRev).init(deal.seed).floors[0]!;
  const h = await on("nightshift");
  // Taps 6 px apart along two lines across the floor, most of it wall here: one a third of a tile inside a wall goes to the open
  // tile beside it, so most of them reach one (48 of 118 before).
  for (const y of [300, 420]) for (let x = 20; x < 370; x += 6) { await h.down(1, x, y); await h.up(1); await h.run(2); }
  const e = await h.events();
  const open = e.filter((x) => floor.grid[nsTile(x.a, x.b)] === T_FLOOR).length;
  check(e.length > 100 && open > e.length * 0.66, "Night Shift: a tap just inside a wall goes to the open tile beside it", { open, of: e.length });
});

test("matchup", async (on) => {
  const deal = dealAt("matchup", "normal", 0) as unknown as { seed: number; matchupRev: number; level?: Level };
  const first = matchupHintSwap(matchupGameFor(deal.matchupRev, deal.level).init(deal.seed))!;
  const h = await on("matchup");
  const box = await h.page.evaluate(() => { const b = document.querySelector("canvas[role=img]")!.getBoundingClientRect(); return { x: b.x, y: b.y, width: b.width, height: b.height }; });
  /** The middle of a cell on the screen, through the stage's own reading of a touch. */
  const middle = (row: number, col: number) => {
    const at: [number, number][] = [];
    for (let x = 4; x < box.width; x += 6) for (let y = 4; y < box.height; y += 6) {
      const c = matchupCellAtShown(box, x, y, MATCHUP_ROWS, MATCHUP_WORLD_H, true);
      if (c && c.row === row && c.col === col) at.push([x, y]);
    }
    return { x: box.x + at.reduce((s, p) => s + p[0], 0) / at.length, y: box.y + at.reduce((s, p) => s + p[1], 0) / at.length };
  };
  const swipe = async (r1: number, c1: number, r2: number, c2: number) => {
    const a = middle(r1, c1), b = middle(r2, c2);
    await h.down(1, a.x, a.y); await h.move(1, (a.x + b.x) / 2, (a.y + b.y) / 2); await h.move(1, b.x, b.y); await h.up(1);
  };
  await h.run(60);
  await swipe(first.row1, first.col1, first.row2, first.col2);
  await h.run(20);
  // The foot of a column the first swap leaves alone.
  const away = first.col1 + first.col2 < MATCHUP_SIZE ? MATCHUP_SIZE - 1 : 0;
  await swipe(MATCHUP_ROWS - 1, away, MATCHUP_ROWS - 2, away);
  await h.run(200);
  const e = await h.events();
  check(e.length === 2 && e[1]!.t - e[0]!.t > 21, "Gemstone: a swipe made while gems fall is played as they settle", { first, e });
});

test("blockfall", async (on) => {
  const h = await on("blockfall");
  await h.run(20);
  await h.down(1, 120, 300);
  for (let i = 1; i <= 12; i++) { await h.move(1, 120 + i * 10, 300); await h.run(2); }
  for (let i = 1; i <= 4; i++) { await h.move(1, 240, 300 + i * 26); await h.run(1); }
  await h.up(1);
  const e = await h.events();
  check(e.some((x) => x.k === BF_INPUT_MOVE) && e.some((x) => x.k === BF_INPUT_DROP), "Blockzone: a slide and then a flick down in one stroke moves it and drops it", e);
});

test("wavefront", async (on) => {
  const h = await on("wavefront");
  await h.run(20);
  await h.down(1, 120, 120); await h.run(4); await h.move(1, 200, 130); await h.run(10); await h.up(1);
  const e = await h.events();
  check(new Set(e.map((x) => x.a)).size >= 2, "Wavefront: a drag that starts high moves the ship", e);
});

test("slipstream", async (on) => {
  const h = await on("slipstream");
  await h.run(400);
  await h.down(1, 120, 560);
  for (let i = 1; i <= 10; i++) { await h.run(3); await h.move(1, 120 + i * 7, 560); }
  await h.run(3); await h.up(1);
  const e = await h.events();
  check(e.filter((x) => x.k === SS_INPUT_SWIPE).length === 1, "Slipstream: a slow slide across is a swipe", e);
  const s = await on("slipstream");
  await s.run(400);
  await s.down(1, 120, 560); await s.run(20); await s.move(1, 124, 556); await s.run(40);
  for (let i = 1; i <= 20; i++) { await s.move(1, 124 + i * 2, 556); await s.run(3); }
  const f = await s.events();
  check(f.every((x) => x.k !== SS_INPUT_SWIPE) && f.some((x) => x.a === 1), "Slipstream: a thumb that holds the sprint may drift without changing lane", f);
  const d = await on("slipstream");
  await d.run(400);
  await d.down(1, 120, 560); await d.run(20); await d.down(2, 250, 500); await d.move(2, 310, 500); await d.run(3); await d.up(2); await d.run(6);
  const g = await d.events();
  check(g.filter((x) => x.k === SS_INPUT_SWIPE).length === 1 && g.at(-1)!.a === 1, "Slipstream: one thumb swipes while the other keeps the sprint", g);
});

test("breaker", async (on) => {
  const h = await on("breaker");
  await h.run(40);
  await h.down(1, 120, 600); await h.move(1, 180, 600); await h.run(12);
  await h.down(2, 320, 500); await h.run(3); await h.up(2); await h.run(6); await h.up(1);
  const e = await h.events();
  check(e.some((x) => x.k !== 7), "Breaker: the other thumb's tap lets the held ball go while the first drags", e);
});

test("bubble", async (on) => {
  const h = await on("bubble");
  await h.run(40);
  for (const dx of [20, -20]) { await h.down(1, 195, 500); await h.move(1, 195 + dx, 380); await h.run(2); await h.up(1); await h.run(4); }
  await h.run(200);
  const e = await h.events();
  check(e.length === 2 && e[1]!.t - e[0]!.t >= 10, "Coral Pop: a shot let go while the last bubble flies leaves as it lands", e);
});

test("cross", async (on) => {
  const h = await on("cross");
  await h.run(120);
  await h.down(1, 195, 500); await h.move(1, 195, 440); await h.run(3);
  check((await h.events()).length === 1, "Spacewalk: a swipe is taken as it is made, not as the finger lifts", await h.events());
  const q = await on("cross");
  await q.run(120);
  for (let i = 0; i < 2; i++) { await q.down(1, 195, 500); await q.move(1, 195, 440); await q.up(1); await q.run(2); }
  const e = await q.events();
  check(e.length === 2 && e[1]!.t - e[0]!.t >= 6, "Spacewalk: a swipe made during a hop is hopped as it lands", e);
});

test("snake", async (on) => {
  const h = await on("snake");
  await h.run(20);
  await h.down(1, 100, 400); await h.down(2, 300, 400); await h.move(2, 300, 340); await h.move(1, 105, 405); await h.run(8);
  const e = await h.events();
  check(e.length === 1, "Meteor: the newest finger steers, and the older one's drift turns nothing", e);
});

test("tightfit", async (on) => {
  const h = await on("tightfit");
  await h.run(60);
  await h.down(1, 80, 400); await h.run(3); await h.down(2, 320, 400); await h.run(3); await h.up(1); await h.run(2); await h.up(2); await h.run(3);
  const e = await h.events();
  check(e.length === 2 && e[0]!.a !== e[1]!.a, "Tight Fit: two overlapping taps spin it both ways", e);
});

test("hitme", async (on) => {
  const h = await on("hitme");
  await h.run(90);
  await h.down(1, 195, 640); await h.run(2); await h.down(2, 60, 300); await h.run(2); await h.up(2); await h.move(1, 195, 500); await h.run(1); await h.up(1);
  const e = await h.events();
  check(e.some((x) => x.b === 1) && e.some((x) => x.b === 0), "Hit Me: one thumb fires while the other holds the card", e);
});

/* -------------------------------------- Run -------------------------------------- */

const page = await context.newPage();
const errors: string[] = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto("http://localhost:4999/");
await page.addScriptTag({ type: "module", content: code });
await page.waitForFunction(() => Boolean(window.touchMount));
const cdp = await context.newCDPSession(page);
for (const [name, fn] of LIST) {
  if (only.length && !only.includes(name)) continue;
  try {
    await fn((type) => open(page, cdp, type, DECODE[type] ? dealAt(type, "normal", 0) : undefined));
  } catch (e) {
    check(false, `${name}: played through`, e instanceof Error ? e.message : String(e));
  }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] }).catch(() => undefined);
}
check(errors.length === 0, "no page errors", errors);
await browser.close();
console.log(failed ? `FAIL touch-check: ${failed} of ${failed + passed} failed` : `PASS touch-check: ${passed} touches reached their games`);
process.exit(failed ? 1 : 0);
