/**
 * Rummy Rush's review pictures (Dec 2026, the first half), a tool: the unregistered stage at 375×667 and 390×844 in
 * headless Chromium (scripts/shots/rummy-shots-page.tsx on new-games-page.ts's Vite server, the app's CSS), the opening table and a
 * table a few turns in (real taps on the canvas through the stage's own pointer path), plus the reveal and the intro
 * example. Writes screenshots/new-games-dec-2026/rummy-*.png.
 *
 *   bun scripts/shots/rummy-shots.ts [--dpr=2]
 */
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { RUMMY_DISCARD_X, RUMMY_PILE_H, RUMMY_PILE_W, RUMMY_PILE_Y, RUMMY_STOCK_X, RUMMY_WORLD_W, rummyHandLayout, RUMMY_CARD_W, RUMMY_CARD_H } from "../../src/lib/arcade/cards/rummy.renderer";
import { rummyGameAt } from "../../src/lib/arcade/cards/rummy";
import { playRummyKit } from "../rummy-kits";
import { newGamesPage } from "./new-games-page";

const OUT = resolve("screenshots/new-games-dec-2026");
const dpr = Number(process.argv.find((a) => a.startsWith("--dpr="))?.slice(6) ?? 2);
const CHROMIUM = [process.env.PLAYWRIGHT_CHROMIUM, "/opt/pw-browsers/chromium"].find((p): p is string => Boolean(p && existsSync(p)));

const { origin, close } = await newGamesPage("/rummy-shots.html", "scripts/shots/rummy-shots-page.tsx");
mkdirSync(OUT, { recursive: true });

const { chromium } = await import("playwright");
const browser = await chromium.launch(CHROMIUM ? { executablePath: CHROMIUM } : {});
const SEED = 77;
const written: string[] = [];
for (const [w, h] of [[375, 667], [390, 844]] as const) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: false });
  const pg = await ctx.newPage();
  const errors: string[] = [];
  pg.on("pageerror", (e) => errors.push(String(e)));
  await pg.goto(`${origin}/rummy-shots.html?view=stage&seed=${SEED}`, { waitUntil: "load", timeout: 120_000 });
  await pg.waitForSelector("canvas", { timeout: 60_000 });
  await pg.waitForTimeout(1_200);
  const file = (name: string) => {
    const f = `${OUT}/rummy-${name}-${w}x${h}.png`;
    written.push(f);
    return f;
  };
  await pg.screenshot({ path: file("stage-start") });
  // A few turns through the stage's own pointer path: the world box is the widest canvas, top-anchored, scaled to fit.
  const box = await pg.evaluate(() => {
    const canvases = [...document.querySelectorAll("canvas")].map((c) => c.getBoundingClientRect()).sort((a, b) => b.width * b.height - a.width * a.height);
    const r = canvases.find((c) => Math.abs(c.width / c.height - 414 / 772) < 0.02) ?? canvases[0]!;
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  const scale = box.w / RUMMY_WORLD_W;
  const tap = async (wx: number, wy: number) => {
    await pg.mouse.move(box.x + wx * scale, box.y + wy * scale);
    await pg.mouse.down();
    await pg.waitForTimeout(40);
    await pg.mouse.up();
    await pg.waitForTimeout(260);
  };
  // Play the kit's own choices for three turns: draw where it drew, discard what it discarded (mirrored on a model sim).
  const kit = playRummyKit("great", SEED, null);
  const game = rummyGameAt(null);
  let state = game.init(SEED);
  for (const ev of kit.events.slice(0, 6)) {
    if (ev.k === 1) await tap(ev.a === 0 ? RUMMY_STOCK_X + RUMMY_PILE_W / 2 : RUMMY_DISCARD_X + RUMMY_PILE_W / 2, RUMMY_PILE_Y + RUMMY_PILE_H / 2);
    else {
      const spot = rummyHandLayout(state).find((s) => s.card === ev.a)!;
      await tap(spot.x + Math.min(RUMMY_CARD_W, 40) / 2, spot.y + RUMMY_CARD_H / 2);
    }
    state = game.step({ ...state, tick: ev.t - 1 }, ev);
  }
  await pg.waitForTimeout(500);
  await pg.screenshot({ path: file("stage-turns") });
  // The last turn half-played: a card drawn, waiting for the discard.
  await tap(RUMMY_STOCK_X + RUMMY_PILE_W / 2, RUMMY_PILE_Y + RUMMY_PILE_H / 2);
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: file("stage-drawn") });
  // The reveal of a finished kit run, and the intro example.
  await pg.addInitScript((a: string) => {
    (window as unknown as { __rummyShots: { answer: string } }).__rummyShots = { answer: a };
  }, kit.answer);
  await pg.goto(`${origin}/rummy-shots.html?view=reveal&seed=${SEED}`, { waitUntil: "load" });
  await pg.waitForSelector("[data-rummy-reveal]", { timeout: 60_000 });
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: file("reveal") });
  await pg.goto(`${origin}/rummy-shots.html?view=intro`, { waitUntil: "load" });
  await pg.waitForSelector("canvas", { timeout: 60_000 });
  await pg.waitForTimeout(800);
  await pg.screenshot({ path: file("intro") });
  if (errors.length) console.log(`page errors at ${w}x${h}:`, errors);
  await ctx.close();
}
await browser.close();
await close();
console.log(`wrote ${written.length} pictures:\n${written.map((f) => `  ${f}`).join("\n")}`);
process.exit(0);
