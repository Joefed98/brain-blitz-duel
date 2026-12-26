/**
 * The computer layout's fairness rule (31 Oct 2026; docs/desktop-layout.md, src/lib/duel/desktopModes.ts):
 * every game's world, rules and simulation are the same on every device; the desktop changes only
 * presentation and input mapping, so the sim receives exactly the inputs a phone would give it and a run
 * replays identically. This check proves it for one game in each desktop mode, rotate and tall included:
 *
 *  1b. Upright text: on Cue Ball's turned table every text is turned back to read upright and no HUD chip is
 *     drawn there (they are on the upright strip); upright, nothing is turned (a canvas spy on fillText).
 *  1. The mapping (pure): a point drawn by a turned arena (tapMapping.ts rotatePoint) maps back through
 *     unrotatePoint to exactly where it was, for many boxes and points; swipes (arenaDelta) and the keys a
 *     rotated game turns (desktopPresentation.ts rotatedKey) move the world the way the key or swipe moves
 *     on screen; every other key passes unchanged; nothing turns without a rotor.
 *  2. Separation (static): no sim, replay or grader (src/lib/arcade/** without renderers, the duel graders
 *     and replays) reads the layout, the presentation, the tap mapping, the window's size or matchMedia, so
 *     no presentation can reach a run's result.
 *  3. Real gestures (headless Chromium, the safe-area harness's room rounds): Cue Ball (rotate), Apex (tall)
 *     and Free Cell (wide) at 1440×900 and 1920×1080 with a mouse (the desktop presentation) and as an
 *     iPhone 11 home-screen app at 414×896 and at 375×667 (the phone's): the same scripted gestures, given in
 *     world units and pressed with real pointer events where each presentation draws them, must reach the
 *     stage as exactly those world points and queue exactly the same input payloads on every presentation.
 *     Free Cell's signed table is drawn at each screen's own shape, so its gestures name cards, not fixed points:
 *     each is pressed in the middle of its visible face as that screen draws it, and must be the card that is sent.
 *  4. Identical sim results: the payloads recorded under the desktop presentation, fed to the game's sim on
 *     the same ticks as the phone's, end in the same state, score and checksum (the game's own engine).
 *
 *   bun scripts/desktop-fairness-check.ts [--part=k/2] [--verbose]   (part 1 plays Cue Ball, part 2 Apex and Free Cell)
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import type { BrowserContext, Page } from "playwright";

import { rotatePoint, unrotatePoint, arenaDelta, type TapBox } from "../src/components/puzzles/tapMapping";
import { rotatedKey } from "../src/lib/desktopPresentation";
import { DESKTOP_MODES } from "../src/lib/duel/desktopModes";
import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, VIEWPORTS, fixThemeClock, openThemeScreen, type ThemeViewport } from "./theme-screens";
import { roomRound } from "./desktop-layout-screens";
import { poolGameForPuzzle } from "../src/lib/arcade/pool";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { FC_INPUT_MOVE, FC_INPUT_TAP, FC_PILE_CELL, freecellGameAt, type FcState } from "../src/lib/arcade/cards/freecell";
import { columnBox } from "../src/lib/arcade/cards/freecell.renderer";
import { fcSignedLayout } from "../src/lib/arcade/cards/freecellSigned.renderer";
import { signedView } from "../src/lib/arcade/cards/signedDeck.renderer";
/** The layout the harness's Cue Ball round deals (theme-screens.ts room()). */
const POOL_DEAL = splitPuzzle(withSeededRandom(41, () => generatePuzzle("pool"))).pub as { seed: number; poolRev?: number; level?: unknown };

/** The table the harness's Free Cell round deals (theme-screens.ts room()). */
const CARD_DEAL = splitPuzzle(withSeededRandom(41, () => generatePuzzle("freecell"))).pub as { seed: number; freecellRev: number; level?: string | null };

const VERBOSE = process.argv.includes("--verbose");
/** In halves since 25 Dec 2026 (252-301 s whole against run-checks' 300 s limit): the pure sections 1 and 2 run in both. */
const PART = process.argv.find((a) => a.startsWith("--part="))?.slice(7).split("/").map(Number);
if (PART && (PART[1] !== 2 || (PART[0] !== 1 && PART[0] !== 2))) throw new Error("desktop-fairness-check runs whole or as --part=1/2 or 2/2");
const failures: string[] = [];
const fail = (m: string) => failures.push(m);
let proofs = 0;

/* ------------------------------------------------------------------ 1. the mapping */

let seed = 12345;
const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32);
for (let i = 0; i < 2000; i++) {
  const rect: TapBox = { left: Math.round(rnd() * 900) + rnd(), top: Math.round(rnd() * 400) + rnd(), width: 100 + rnd() * 1200, height: 100 + rnd() * 900 };
  const x = rnd() * rect.height;
  const y = rnd() * rect.width;
  const shown = rotatePoint(rect, x, y);
  const back = unrotatePoint(rect, shown.clientX, shown.clientY);
  if (Math.abs(back.x - x) > 1e-9 || Math.abs(back.y - y) > 1e-9) fail(`mapping: (${x}, ${y}) came back as (${back.x}, ${back.y})`);
  if (back.box.width !== rect.height || back.box.height !== rect.width) fail("mapping: the turned box's own size is not its screen size swapped");
  if (shown.clientX < rect.left - 1e-9 || shown.clientX > rect.left + rect.width + 1e-9 || shown.clientY < rect.top - 1e-9 || shown.clientY > rect.top + rect.height + 1e-9) fail("mapping: a point of the arena shows outside its screen box");
  proofs++;
}
// Directions: the world direction a key or swipe becomes must move on screen the way the key points.
const rect: TapBox = { left: 100, top: 50, width: 800, height: 400 };
const WORLD_DIR: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0], w: [0, -1], d: [1, 0], s: [0, 1], a: [-1, 0] };
const SCREEN_DIR: Record<string, [number, number]> = { ArrowUp: [0, -1], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowLeft: [-1, 0], w: [0, -1], d: [1, 0], s: [0, 1], a: [-1, 0] };
const turned = { closest: () => ({}) } as unknown as Element;
const upright = { closest: () => null } as unknown as Element;
for (const key of Object.keys(SCREEN_DIR)) {
  const world = WORLD_DIR[rotatedKey(key, "all")]!;
  const a = rotatePoint(rect, 200, 200);
  const b = rotatePoint(rect, 200 + world[0] * 10, 200 + world[1] * 10);
  const screen = [Math.sign(Math.round(b.clientX - a.clientX)), Math.sign(Math.round(b.clientY - a.clientY))];
  if (screen[0] !== SCREEN_DIR[key]![0] || screen[1] !== SCREEN_DIR[key]![1]) fail(`keys: "${key}" on a turned world moves the world ${rotatedKey(key, "all")}, which shows as (${screen.join(", ")}) on screen`);
  // A swipe in that screen direction becomes the same world direction.
  const d = arenaDelta(turned, SCREEN_DIR[key]![0] * 30, SCREEN_DIR[key]![1] * 30);
  if (Math.sign(d.dx) !== world[0] || Math.sign(d.dy) !== world[1]) fail(`swipes: a ${key} swipe on a turned world becomes (${d.dx}, ${d.dy}), want the world's ${rotatedKey(key, "all")}`);
  const flat = arenaDelta(upright, 13, -7);
  if (flat.dx !== 13 || flat.dy !== -7) fail("swipes: an upright arena's swipe changed");
  proofs++;
}
for (const key of [" ", "Enter", "c", "i", "o", "z", "Backspace", "1"]) {
  if (rotatedKey(key, "all") !== key || rotatedKey(key, "arrows") !== key) fail(`keys: "${key}" is not a direction but was turned`);
}
for (const key of ["w", "a", "s", "d"]) if (rotatedKey(key, "arrows") !== key) fail(`keys: "${key}" turned for a game whose letters are not directions`);
for (const key of Object.keys(SCREEN_DIR)) if (rotatedKey(key, null) !== key) fail(`keys: "${key}" turned with no rotation`);
// Only top-down games turn, and only rotate games say which keys turn.
for (const [type, info] of Object.entries(DESKTOP_MODES)) if (info.keys && info.mode !== "rotate") fail(`modes: ${type} turns keys but is ${info.mode}`);

/* ------------------------------------------------------------------ 1b. upright text on the turned table */

{
  // Cue Ball is the one rotate game (Joe, 31 Oct 2026). On its turned table (the rotor turns a quarter turn
  // clockwise) every text it draws must be turned back a quarter turn, so it reads upright on screen, and no
  // HUD chip may be drawn there at all (they are on the upright strip, ArcadeCanvasStage `hud`).
  const { createCanvas } = await import("@napi-rs/canvas");
  const { drawPool, drawPoolHud } = await import("../src/lib/arcade/pool.renderer");
  const { poolGameFor, POOL_W, POOL_H } = await import("../src/lib/arcade/pool");
  let s = poolGameFor(2).init(4242) as Parameters<typeof drawPool>[1];
  const texts: { text: string; angle: number }[] = [];
  const canvas = createCanvas(POOL_W, POOL_H);
  const ctx = canvas.getContext("2d") as unknown as CanvasRenderingContext2D;
  const fill = ctx.fillText.bind(ctx);
  ctx.fillText = ((text: string, x: number, y: number) => {
    const m = ctx.getTransform();
    texts.push({ text, angle: Math.atan2(m.b, m.a) });
    fill(text, x, y);
  }) as typeof ctx.fillText;
  drawPool(ctx, s, null, true);
  const balls = texts.length;
  if (balls < 7) fail(`upright text: only ${balls} ball numbers drawn on the turned table`);
  for (const t of texts) {
    if (Math.abs(t.angle + Math.PI / 2) > 1e-6) fail(`upright text: "${t.text}" drawn at ${((t.angle * 180) / Math.PI).toFixed(0)}° on the turned table (want -90°, upright once the rotor turns it +90°)`);
    if (/[A-Z]{2}/.test(t.text)) fail(`upright text: the HUD chip "${t.text}" is drawn on the turned table`);
  }
  // Upright (a phone): the same numbers unturned and the HUD on the table as before.
  texts.length = 0;
  drawPool(ctx, s, null, false);
  for (const t of texts) if (Math.abs(t.angle) > 1e-6) fail(`upright text: "${t.text}" turned on an upright table`);
  // The strip: the HUD alone, upright.
  texts.length = 0;
  drawPoolHud(ctx, s);
  for (const t of texts) if (Math.abs(t.angle) > 1e-6) fail(`upright text: the HUD strip draws "${t.text}" turned`);
  void s;
  s = s as never;
  proofs++;
}

/* ------------------------------------------------------------------ 2. separation */

const FORBIDDEN = [/layoutMode/, /desktopPresentation/, /tapMapping/, /desktopModes/, /matchMedia/, /innerWidth/, /innerHeight/, /data-arena-rotor/, /devicePixelRatio/];
function sources(dir: string, keep: (f: string) => boolean): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...sources(path, keep));
    else if (keep(path)) out.push(path);
  }
  return out;
}
const simFiles = [
  ...sources("src/lib/arcade", (f) => f.endsWith(".ts") && !f.endsWith(".renderer.ts")),
  ...sources("src/lib/duel", (f) => /(\.server\.ts|grade\w*\.ts|replay\w*\.ts|\/cards\.ts|\/racing\.ts|\/snake\.ts|\/pool\w*\.ts)$/.test(f)),
].filter((f) => !/\/(lowEnd|clock|diagnostics)\.ts$/.test(f));
let scanned = 0;
for (const file of simFiles) {
  const text = readFileSync(file, "utf8");
  // Only code: comments may mention the layout.
  const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
  for (const re of FORBIDDEN) if (re.test(code)) fail(`separation: ${file} uses ${re.source} (a sim, replay or grader must not see the presentation)`);
  scanned++;
}
if (scanned < 100) fail(`separation: only ${scanned} sim, replay and grader files scanned`);

/* ------------------------------------------------------------------ 3. real gestures */

const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const ALL_GAMES = [
  { type: "pool", name: "Cue Ball (rotate)", mode: "rotate", part: 1 },
  { type: "racing", name: "Apex (tall)", mode: "tall", part: 2 },
  { type: "freecell", name: "Free Cell (wide)", mode: "wide", part: 2 },
] as const;
const GAMES = ALL_GAMES.filter((g) => !PART || g.part === PART[0]);
const PHONES = VIEWPORTS.filter((v) => !v.desktop);
const DESKTOPS: ThemeViewport[] = [
  { name: "1440x900", w: 1440, h: 900, desktop: true },
  { name: "1920x1080", w: 1920, h: 1080, desktop: true },
];

interface Captured {
  points: ({ x: number; y: number } | null)[];
  payloads: unknown[];
  rotated: boolean;
  mode: string | null;
  scale: number;
}

/** The scripted gestures, in world units: presses, short drags and long drags spread over the world. */
function gestures(W: number, H: number): { x: number; y: number }[][] {
  const out: { x: number; y: number }[][] = [];
  const g = (fx: number, fy: number) => ({ x: Math.round(W * fx), y: Math.round(H * fy) });
  for (const [fx, fy] of [[0.5, 0.55], [0.3, 0.35], [0.72, 0.62], [0.2, 0.8]] as const) out.push([g(fx, fy)]);
  out.push([g(0.5, 0.6), g(0.5, 0.7), g(0.48, 0.78), g(0.46, 0.86)]);
  out.push([g(0.25, 0.3), g(0.3, 0.32), g(0.4, 0.36), g(0.55, 0.4), g(0.6, 0.42)]);
  out.push([g(0.7, 0.75), g(0.62, 0.6), g(0.55, 0.5)]);
  return out;
}

/**
 * Free Cell's gestures (approved by Joe, 24 Dec 2026): the signed table moves its cards with the screen's shape, so each
 * names its card (pile, index) and where it goes: four taps and three drags, as many points as `gestures`. Moves that
 * are allowed, refused (a buried card) and to a free cell.
 */
const CARD_GESTURES: readonly { card: readonly [number, number]; to?: number; points: number }[] = [
  { card: [3, 4], points: 1 },
  { card: [2, 2], points: 1 },
  { card: [6, 4], points: 1 },
  { card: [7, 3], points: 1 },
  { card: [4, 4], to: 3, points: 4 },
  { card: [2, 1], to: 5, points: 5 },
  { card: [0, 4], to: FC_PILE_CELL, points: 3 },
];

/** Those gestures in world units on a table drawn `size` CSS px, and the payload each must queue. */
function cardGestures(size: { width: number; height: number }, W: number, H: number): { strokes: { x: number; y: number }[][]; payloads: unknown[] } {
  const { h, u } = signedView({ width: Math.round(size.width), height: Math.round(size.height) });
  const game = freecellGameAt(CARD_DEAL.freecellRev, CARD_DEAL.level);
  let state = game.init(CARD_DEAL.seed) as FcState;
  const strokes: { x: number; y: number }[][] = [];
  const payloads: unknown[] = [];
  for (const [n, { card, to, points }] of CARD_GESTURES.entries()) {
    const layout = fcSignedLayout(state, h, u);
    // The middle of what shows of a card: the next column covers its right side, the next card its foot.
    const face = (pile: number, index: number) => {
      const count = state.cols[pile]!.length;
      if (index < 0 || index >= count) throw new Error(`Free Cell gesture ${n + 1}: no card ${index} in pile ${pile}`);
      const b = columnBox(layout, pile, index, count);
      const showsW = columnBox(layout, 1, 0, 1).x - columnBox(layout, 0, 0, 1).x;
      const showsH = index < count - 1 ? Math.min(b.h, columnBox(layout, pile, index + 1, count).y - b.y) : b.h;
      return { x: b.x + showsW / 2, y: b.y + showsH / 2 };
    };
    const from = face(card[0], card[1]);
    const end = to === undefined ? from
      : to >= FC_PILE_CELL ? { x: layout.row.cellX(to - FC_PILE_CELL) + layout.row.w / 2, y: layout.signed!.cellY + layout.row.h / 2 }
      : face(to, state.cols[to]!.length - 1);
    // Table units to the stage's world: the stage maps the whole table, however tall, onto H.
    strokes.push(Array.from({ length: points }, (_, i) => {
      const at = points > 1 ? i / (points - 1) : 0;
      return { x: Math.round(((from.x + (end.x - from.x) * at) / 390) * W), y: Math.round(((from.y + (end.y - from.y) * at) / h) * H) };
    }));
    const payload = { k: to === undefined ? FC_INPUT_TAP : FC_INPUT_MOVE, a: card[0], b: card[1], c: to ?? 0 };
    payloads.push(payload);
    state = game.step(state, { t: state.tick + 1, ...payload, d: 0 } as never) as FcState;
  }
  return { strokes, payloads };
}

/**
 * 24 Dec 2026: the cue is played in real time (poolCue.ts: held still for 120 ms on the way forward is a new, softer power). A
 * computer busy enough to hold a scripted step back this long has not made the scripted gesture, so the round is opened
 * again and played afresh, up to HAND_TRIES times; whatever the last one sent is judged as it stands.
 */
const HAND_STILL_MS = 100;
const HAND_TRIES = 4;

async function play(page: Page, type: string): Promise<Captured> {
  // Where each presentation draws the world: its arena's screen box, turned or not.
  const geo = await page.evaluate(() => {
    const arena = document.querySelector("[data-arcade-play] [data-game-arena]") as HTMLElement;
    const slot = arena.closest("[data-arena-slot]") as HTMLElement;
    const r = arena.getBoundingClientRect();
    const cs = getComputedStyle(slot);
    (window as unknown as Record<string, unknown>).__duelzWorldPoints = [];
    (window as unknown as Record<string, unknown>).__duelzPayloads = [];
    return {
      rect: { left: r.left, top: r.top, width: r.width, height: r.height },
      rotated: Boolean(arena.closest("[data-arena-rotor]")),
      W: Number(cs.getPropertyValue("--arena-w")),
      H: Number(cs.getPropertyValue("--arena-h")),
      mode: (document.querySelector("[data-arcade-play]") as HTMLElement).getAttribute("data-desktop-mode"),
    };
  });
  const own = geo.rotated ? { w: geo.rect.height, h: geo.rect.width } : { w: geo.rect.width, h: geo.rect.height };
  const toScreen = (p: { x: number; y: number }) => {
    const lx = (p.x / geo.W) * own.w;
    const ly = (p.y / geo.H) * own.h;
    if (geo.rotated) {
      const s = rotatePoint(geo.rect, lx, ly);
      return { x: s.clientX, y: s.clientY };
    }
    return { x: geo.rect.left + lx, y: geo.rect.top + ly };
  };
  const cards = type === "freecell" ? cardGestures({ width: own.w, height: own.h }, geo.W, geo.H) : null;
  const strokes = cards?.strokes ?? gestures(geo.W, geo.H);
  for (const stroke of strokes) {
    const [first, ...rest] = stroke;
    const a = toScreen(first!);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    for (const p of rest) {
      const b = toScreen(p);
      await page.mouse.move(b.x, b.y);
    }
    await page.mouse.up();
    await page.waitForTimeout(120);
  }
  // Cue Ball: the aim the strokes set is shot with the power control (upright, under the table): pulled half its
  // own pull length, so the same shot leaves every presentation; its payload carries the aimed angle into the sim.
  const power = page.locator('[data-game-controls="power"] canvas').first();
  if (await power.count()) {
    const b = (await power.boundingBox())!;
    const x0 = b.x + b.width * 0.92;
    const y0 = b.y + b.height / 2;
    await page.mouse.move(x0, y0);
    await page.mouse.down();
    for (let k = 1; k <= 5; k++) await page.mouse.move(x0 - (b.width * 0.85 * 0.5 * k) / 5, y0);
    await page.mouse.up();
    await page.waitForTimeout(200);
  }
  // Cue Ball from poolRev 9 (23 Dec 2026): no power control. A tap sets the aim, then the cue is pulled back from behind
  // the white, on past full power, and pushed through, so the same shot leaves every presentation.
  const cue: { x: number; y: number }[] = [];
  let stalled = false;
  if (await page.locator("[data-slot-touch]").count()) {
    const white = poolGameForPuzzle(POOL_DEAL).init(POOL_DEAL.seed).balls.find((b) => b.id === 0)!;
    const w = { x: white.x / 256, y: white.y / 256 };
    const dir = { x: 180 - w.x, y: 300 - w.y };
    const len = Math.hypot(dir.x, dir.y);
    const back = (px: number) => ({ x: Math.round(w.x - (dir.x / len) * px), y: Math.round(w.y - (dir.y / len) * px) });
    const tap = toScreen({ x: 180, y: 300 });
    await page.evaluate(() => {
      const w = window as unknown as { __hand: { type: string; at: number }[] };
      w.__hand = [];
      for (const type of ["pointerdown", "pointermove", "pointerup"]) window.addEventListener(type, () => w.__hand.push({ type, at: performance.now() }), { capture: true });
    });
    await page.mouse.move(tap.x, tap.y);
    await page.mouse.down();
    await page.mouse.up();
    await page.waitForTimeout(120);
    // 25 Dec 2026: the push goes on past where the cue was taken hold of, so the tip reaches the white whatever the hand's speed; before it stopped exactly there.
    const path = [20, 50, 80, 110, 140, 170, 200, 160, 120, 80, 40, 0, -20].map(back);
    cue.push({ x: 180, y: 300 }, { x: 180, y: 300 }, ...path, path[path.length - 1]!);
    await page.mouse.move(toScreen(path[0]!).x, toScreen(path[0]!).y);
    await page.mouse.down();
    for (const p of path.slice(1)) {
      await page.mouse.move(toScreen(p).x, toScreen(p).y);
      await page.waitForTimeout(40);
    }
    await page.mouse.up();
    await page.waitForTimeout(400);
    const hand = await page.evaluate(() => (window as unknown as { __hand: { type: string; at: number }[] }).__hand);
    const push = hand.slice(hand.map((e) => e.type).lastIndexOf("pointerdown"));
    stalled = hand[1]!.at - hand[0]!.at >= HAND_STILL_MS || push.some((e, i) => i > 0 && e.at - push[i - 1]!.at >= HAND_STILL_MS);
  }
  const got = await page.evaluate(() => {
    const w = window as unknown as { __duelzWorldPoints: ({ x: number; y: number } | null)[]; __duelzPayloads: unknown[] };
    return { points: w.__duelzWorldPoints, payloads: w.__duelzPayloads };
  });
  return { ...got, stalled, cue, strokes, wantPayloads: cards?.payloads ?? null, rotated: geo.rotated, mode: geo.mode, scale: own.w / geo.W, ...{ W: geo.W, H: geo.H } } as Captured;
}

/** The world points each gesture should reach the stage as: down, every move, then up at the last point. */
function expected(strokes: { x: number; y: number }[][]): { x: number; y: number }[] {
  return strokes.flatMap((stroke) => [...stroke, stroke[stroke.length - 1]!]);
}

/**
 * Changed 24 Dec 2026 (Joe's standing rule): since poolRev 9 (23 Dec 2026) Cue Ball's 3D view stands upright behind the white and is not
 * turned, so the turned table is the flat one a device without 3D gets; the check plays that, and section 3b proves the 3D round
 * stands upright. Before: whichever view the browser drew.
 */
async function flatTable(context: BrowserContext): Promise<void> {
  await context.addInitScript(() => {
    (window as unknown as { __DUELZ_3D__: string[] }).__DUELZ_3D__ = [];
  });
}

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-desktop-fairness", buildId: "desktop-fairness-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
const recorded: Record<string, { at: string; payloads: unknown[]; points: string; scale: number }[]> = {};
try {
  for (const game of GAMES) {
    recorded[game.type] = [];
    let tries = 0;
    for (let v = 0; v < DESKTOPS.length + PHONES.length; v++) {
      const viewport = [...DESKTOPS, ...PHONES][v]!;
      const at = `${game.type} ${viewport.name}`;
      const { context, page } = await openThemeScreen(browser, server.origin, roomRound(game.type, true), viewport, game.type === "pool" ? flatTable : undefined);
      page.on("pageerror", (e) => fail(`${at}: page error: ${String(e.message ?? e).slice(0, 160)}`));
      try {
        await page.locator("[data-arcade-play] [data-game-arena]").first().waitFor({ timeout: 30_000 });
        const got = (await play(page, game.type)) as Captured & { stalled: boolean; W: number; H: number; cue: { x: number; y: number }[]; strokes: { x: number; y: number }[][]; wantPayloads: unknown[] | null };
        if (got.stalled && ++tries < HAND_TRIES) {
          if (VERBOSE) console.log(`${at}: the hand was held up; played again`);
          v--;
          continue;
        }
        tries = 0;
        const desktop = Boolean(viewport.desktop);
        if (desktop && got.mode !== game.mode) fail(`${at}: desktop mode ${got.mode}, want ${game.mode}`);
        if (!desktop && got.mode !== null) fail(`${at}: a phone shows desktop mode ${got.mode}`);
        if (got.rotated !== (desktop && game.mode === "rotate")) fail(`${at}: ${got.rotated ? "turned" : "upright"}, want ${desktop && game.mode === "rotate" ? "turned" : "upright"}`);
        const want = [...expected(got.strokes), ...got.cue];
        const points = got.points.map((p) => (p ? `${p.x},${p.y}` : "null")).join(" ");
        const wanted = want.map((p) => `${p.x},${p.y}`).join(" ");
        // A phone draws the world at under 1 CSS px a unit in places; there a pressed point may land a unit off
        // (the screen cannot address it), so the phone's own points are the reference for its payloads below.
        // A press the game ignores (Apex's stick takes presses near it only) maps nothing after it, so the points
        // must be the script's in order with none invented, and the same on every presentation.
        let i = 0;
        for (const p of got.points) {
          while (i < want.length && (!p || want[i]!.x !== p.x || want[i]!.y !== p.y)) i++;
          if (i >= want.length) break;
          i++;
        }
        if (got.scale >= 1 && (i > want.length || got.points.some((p) => !p) || !got.points.every((p, k) => {
          let j = 0;
          for (const q of got.points.slice(0, k + 1)) {
            while (j < want.length && (want[j]!.x !== q!.x || want[j]!.y !== q!.y)) j++;
            if (j >= want.length) return false;
            j++;
          }
          return true;
        })))
          fail(`${at}: the stage received world points ${points.slice(0, 160)}… that are not the scripted ${wanted.slice(0, 160)}… in order`);
        if (got.points.length < 4) fail(`${at}: only ${got.points.length} pointer positions mapped`);
        // Free Cell: every screen, the smallest phone too, sends the very cards the script named. Its points differ from
        // screen to screen by design, so the sizes are compared below by which point of the script each one is.
        let spots = points;
        if (got.wantPayloads) {
          if (JSON.stringify(got.payloads) !== JSON.stringify(got.wantPayloads)) fail(`${at}: sent ${JSON.stringify(got.payloads)}, not the cards pressed ${JSON.stringify(got.wantPayloads)}`);
          let j = 0;
          spots = got.points.map((p) => {
            while (j < want.length && (!p || want[j]!.x !== p.x || want[j]!.y !== p.y)) j++;
            return j < want.length ? `#${j++}` : "none";
          }).join(" ");
        }
        recorded[game.type]!.push({ at, payloads: got.payloads, points: spots, scale: got.scale });
        if (VERBOSE) console.log(`${at}: ${got.points.length} points, ${got.payloads.length} payloads, scale ${got.scale.toFixed(2)}${got.rotated ? ", turned" : ""}`);
        proofs++;
      } catch (e) {
        fail(`${at}: harness: ${String((e as Error).message ?? e).split("\n")[0]}`);
      } finally {
        await context.close();
      }
    }
    // Every desktop presentation queues exactly the payloads the first desktop size did, and the phone at a
    // scale of 1 or more the same (the 414×896 app draws these worlds at about 1 px a unit).
    const runs = recorded[game.type]!;
    const ref = JSON.stringify(runs[0]?.payloads ?? []);
    // Every desktop size, and every phone that draws the world at 1 CSS px a unit or more (below that a screen
    // pixel spans more than a unit, so a press can land a unit off: that is the phone's own resolution).
    for (const run of runs.slice(1).filter((r, k) => k < DESKTOPS.length - 1 || r.scale >= 1)) {
      if (JSON.stringify(run.payloads) !== ref) fail(`${run.at}: payloads differ from ${runs[0]!.at}`);
      if (run.points !== runs[0]!.points) fail(`${run.at}: world points differ from ${runs[0]!.at}`);
    }
    if (!runs[0]?.payloads.length) fail(`${game.type}: the gestures queued no input payload to compare`);
  }
  /* 3b. Cue Ball's 3D round on a desktop: upright, not turned */
  if (GAMES.some((g) => g.type === "pool")) await poolIn3d();
} finally {
  await browser.close();
  await server.close();
}

async function poolIn3d(): Promise<void> {
  const { context, page } = await openThemeScreen(browser, server.origin, roomRound("pool", true), DESKTOPS[0]!);
  try {
    await page.locator("[data-arcade-play] [data-game-arena]").first().waitFor({ timeout: 30_000 });
    const three = await page.evaluate(() => ({ mode: document.querySelector("[data-arcade-play]")?.getAttribute("data-desktop-mode"), turned: Boolean(document.querySelector("[data-arena-rotor]")) }));
    if (three.mode !== "tall" || three.turned) fail(`pool in 3D: desktop mode ${three.mode}${three.turned ? ", turned" : ""}, want tall and upright`);
    proofs++;
  } catch (e) {
    fail(`pool in 3D: harness: ${String((e as Error).message ?? e).split("\n")[0]}`);
  } finally {
    await context.close();
  }
}

/* ------------------------------------------------------------------ 4. identical sim results */

const ENGINES: Record<string, () => Promise<{ init: (seed: number) => unknown; step: (s: unknown, input: unknown) => unknown; score: (s: unknown) => number; checksum?: (s: unknown) => string | number }>> = {
  // The revisions rooms deal today (golf, pool, racing and cards tuning, 31 Oct 2026).
  pool: async () => (await import("../src/lib/arcade/pool")).poolGameFor(2) as never,
  racing: async () => (await import("../src/lib/arcade/racing")).racingGameFor(2) as never,
  freecell: async () => (await import("../src/lib/arcade/cards/freecell")).freecellGameFor(2) as never,
};
for (const game of GAMES) {
  const runs = recorded[game.type] ?? [];
  if (runs.length < 2) continue;
  let engine;
  try {
    engine = await ENGINES[game.type]!();
  } catch (e) {
    fail(`${game.type}: engine: ${String((e as Error).message ?? e).split("\n")[0]}`);
    continue;
  }
  if (!engine?.init) {
    fail(`${game.type}: no engine export to replay`);
    continue;
  }
  const result = (payloads: unknown[]) => {
    let state = engine.init(4242);
    // One queued payload every 45 ticks (as a discrete stage sends one a tick), then 600 ticks to settle.
    const end = payloads.length * 45 + 600;
    for (let tick = 1; tick <= end; tick++) {
      const p = tick % 45 === 0 ? (payloads[tick / 45 - 1] as Record<string, number> | undefined) : undefined;
      const input = p ? { t: tick, k: p["k"] ?? 7, a: p["a"] ?? 0, b: p["b"] ?? 0, c: p["c"] ?? 0, d: p["d"] ?? 0 } : null;
      state = engine.step(state, input);
    }
    return JSON.stringify({ score: engine.score(state), check: engine.checksum?.(state) ?? null, state });
  };
  let ref: string;
  try {
    ref = result(runs[0]!.payloads);
  } catch (e) {
    fail(`${game.type}: replay: ${String((e as Error).message ?? e).split("\n")[0]}`);
    continue;
  }
  for (const run of runs.slice(1)) {
    if (JSON.stringify(run.payloads) !== JSON.stringify(runs[0]!.payloads)) continue; // judged in 3 for desktops; a phone below 1 px a unit may press a neighbouring unit
    if (result(run.payloads) !== ref) fail(`${run.at}: the sim ended differently from ${runs[0]!.at} on the same payloads`);
    proofs++;
  }
  if (VERBOSE) console.log(`${game.type}: ${runs.length} presentations replayed`);
}

for (const f of failures) console.log(`  ${f}`);
if (failures.length) {
  console.log(`FAIL: desktop fairness: ${failures.length} problem(s)`);
  process.exit(1);
}
console.log(
  `PASS: desktop fairness: ${proofs} proofs. A turned arena maps every point back exactly; keys and swipes on a turned world move it the way they move on screen; ${scanned} sim, replay and grader files never see the presentation; ${GAMES.map((g) => g.name).join(", ")} receive${GAMES.length === 1 ? "s" : ""} the scripted world points and the same payloads at 1440x900 and 1920x1080 and on every phone drawing them at 1 px a unit or more; the same payloads give the same sim state, score and checksum.`,
);
