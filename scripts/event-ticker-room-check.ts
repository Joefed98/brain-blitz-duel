/**
 * event-ticker-room-check (25 Dec 2026): the in-game event ticker covers nothing and makes no board smaller (docs/live/ticker.md).
 *
 * Every live game's round in a room of 16 with 16-character names, through the app's own room screen (scripts/safe-area-harness.tsx),
 * at 375 x 667 and 390 x 844, and in Safari with its bars showing (390 x 664) where the game has the strip there. The page's clock is stopped, so each pair of pictures is the same instant:
 *   1. lines hidden and lines showing: every pixel that differs is inside the ticker's own strip;
 *   2. the strip starts where the header ends, the game starts where the strip ends, and nothing that can be tapped or played is
 *      under it;
 *   3. with the strip taken away: nothing that can be tapped was bigger, and what is drawn was the same size (blocks of the picture
 *      are found again unscaled in the same column);
 *   4. no line is cut: every one lies whole inside the strip in text of 10 px or more, with no "…".
 * A game outside TICKER_ROOM (src/lib/live/ticker/room.ts) draws no strip.
 *
 *   bun scripts/event-ticker-room-check.ts [game…] [--part=k/n] [--shots=<folder>] [--report]
 * Frame times are event-ticker-frames-check's.
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright";
import { createCanvas, loadImage } from "@napi-rs/canvas";

import { freezeClock } from "./browser-load";
import { startSafeAreaServer } from "./safe-area-server";
import { sixteen } from "./event-ticker-lib";
import { CHROMIUM_PATHS, openThemeScreen, partOf } from "./theme-screens";
import { ACTIVE_PUZZLE_TYPES } from "../src/lib/duel/catalogue";
import type { PuzzleType } from "../src/lib/duel/types";
import { hasTickerRoom } from "../src/lib/live/ticker/room";

const argv = process.argv.slice(2);
const REPORT = argv.includes("--report");
const SHOTS = argv.find((a) => a.startsWith("--shots="))?.slice(8);
if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const ONLY = argv.filter((a) => !a.startsWith("--"));
/** `--sizes=390x664,360x640` measures at others (a tool: the check is these three). */
const SIZES = (argv.find((a) => a.startsWith("--sizes="))?.slice(8) ?? "375x667,390x844,390x664").split(",").map((s) => s.split("x").map(Number) as [number, number]);
/** A tappable piece this much smaller (px) counts; less is a pixel's rounding. */
const PIECE_PX = 1.5;
/** The share of the picture's blocks that must be found again unscaled. */
const SAME_SHARE = 0.4;
/** …or, in a world that scrolls or flies, that share of what its own movement leaves. */
const MOVING_SHARE = 0.6;

let passes = 0;
const failures: string[] = [];
function check(ok: boolean, label: string): boolean {
  if (ok) passes++;
  else {
    failures.push(label);
    console.log(`  FAIL ${label}`);
  }
  return ok;
}

interface Pic { w: number; h: number; d: Uint8ClampedArray }
async function pic(b: Buffer): Promise<Pic> {
  const m = await loadImage(b);
  const c = createCanvas(m.width, m.height);
  const x = c.getContext("2d");
  x.drawImage(m, 0, 0);
  return { w: m.width, h: m.height, d: x.getImageData(0, 0, m.width, m.height).data };
}
/**
 * The rows between which two pictures differ, leaving out what moves by itself: what `again`, a second picture of `b`'s screen, and
 * `back`, a second one of `a`'s taken after them, show changing. (`back` since 2 Jan 2027: on a busy machine a game could still be
 * settling between the first two pictures alone, and its own change read as the ticker covering it. A covered pixel differs every time.)
 */
function differ(a: Pic, b: Pic, again: Pic, back: Pic): { n: number; top: number; bottom: number } {
  const still = (p: Pic, q: Pic, i: number) => p.d[i] === q.d[i] && p.d[i + 1] === q.d[i + 1] && p.d[i + 2] === q.d[i + 2];
  let n = 0;
  let top = Infinity;
  let bottom = -1;
  for (let i = 0; i < a.d.length; i += 4)
    if (still(b, again, i) && still(a, back, i) && !still(a, b, i)) {
      const y = Math.floor(i / 4 / a.w);
      n++;
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  return { n, top, bottom };
}
/**
 * The share of the detailed 20 px blocks of `a` (from row `a0`) found in `b` (from row `b0`) as they were, having moved up or down
 * by one of three amounts (a board may sit in the middle, its buttons at the bottom). A picture drawn 5 % smaller moves its blocks
 * by a different amount in every row, and sideways away from the middle, so few share one. `dx`: a scrolling world's own step.
 */
function sameSize(a: Pic, a0: number, b: Pic, b0: number, dx = 0): number {
  const B = 20;
  const lum = (p: Pic, x: number, y: number) => { const i = (y * p.w + x) * 4; return (p.d[i]! * 3 + p.d[i + 1]! * 6 + p.d[i + 2]!) / 10; };
  let all = 0;
  const moved: number[] = [];
  for (let y = a0; y + B <= a.h; y += B)
    for (let x = 4; x + B <= a.w; x += B) {
      if (x + dx < 0 || x + dx + B > b.w) continue;
      const v: number[] = [];
      for (let q = 0; q < B; q += 2) for (let p = 0; p < B; p += 2) v.push(lum(a, x + p, y + q));
      const mean = v.reduce((s, c) => s + c, 0) / v.length;
      const detail = v.reduce((s, c) => s + Math.abs(c - mean), 0) / v.length;
      if (detail < 10) continue;
      all++;
      let best = detail * 0.22 * v.length;
      let at: number | null = null;
      for (let dy = -34; dy <= 34; dy++) {
        const y1 = y - a0 + b0 + dy;
        if (y1 < b0 || y1 + B > b.h) continue;
        let s = 0;
        for (let q = 0, k = 0; q < B && s < best; q += 2) for (let p = 0; p < B; p += 2, k++) s += Math.abs(lum(b, x + dx + p, y1 + q) - v[k]!);
        if (s < best) [best, at] = [s, dy];
      }
      if (at !== null) moved.push(at);
    }
  let left = moved;
  let found = 0;
  for (let n = 0; n < 3 && left.length; n++) {
    let most = 0;
    let where = 0;
    for (let dy = -34; dy <= 34; dy++) {
      const c = left.filter((m) => Math.abs(m - dy) <= 1).length;
      if (c > most) [most, where] = [c, dy];
    }
    found += most;
    left = left.filter((m) => Math.abs(m - where) > 1);
  }
  return all ? found / all : 1;
}

/** sameSize for a world that also scrolls sideways: the best one step. */
function scrolled(a: Pic, a0: number, b: Pic, b0: number): number {
  let best = 0;
  for (let dx = -26; dx <= 26; dx++) best = Math.max(best, sameSize(a, a0, b, b0, dx));
  return best;
}

interface Box { t: string; x: number; y: number; w: number; h: number }
const look = () => {
  const box = (e: Element) => { const r = e.getBoundingClientRect(); return { t: `${e.tagName}.${Object.keys((e as HTMLElement).dataset ?? {})[0] ?? ""}.${String((e as HTMLElement).getAttribute("class") ?? "").slice(0, 24)}`, x: r.x, y: r.y, w: r.width, h: r.height }; };
  const region = document.querySelector("[data-game-region]")!;
  const strip = document.querySelector("[data-event-ticker]");
  const lines = [...document.querySelectorAll<HTMLElement>("[data-tick]:not([data-gone])")];
  const arena = region.querySelector("[data-game-arena]");
  return {
    head: box(document.querySelector("[data-game-frame-header]")!),
    strip: strip ? box(strip) : null,
    region: box(region),
    taps: [...region.querySelectorAll("button, input, [role=button], [data-pointer-index]")].map(box),
    arena: arena ? box(arena) : null,
    lines: lines.map((e) => ({ ...box(e), text: e.textContent ?? "", px: Math.min(...[e, ...e.querySelectorAll("b, span")].filter((n) => n.childNodes.length && [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent!.trim())).map((n) => parseFloat(getComputedStyle(n).fontSize))), cut: e.scrollWidth > e.clientWidth + 1 })),
  };
};
type Seen = { head: Box; strip: Box | null; region: Box; taps: Box[]; arena: Box | null; lines: (Box & { text: string; px: number; cut: boolean })[] };

async function open(browser: Browser, origin: string, type: PuzzleType): Promise<{ page: Page; close: () => Promise<void> }> {
  const { page, context } = await openThemeScreen(browser, origin, { name: type, mode: "room", plain: true, room: sixteen(type), globals: { __DUELZ_EVENT_TICKER__: true }, waitMs: 200 }, { name: "375x667", w: 375, h: 667 }, async (c) => { await c.clock.install(); });
  await page.waitForSelector("[data-game-frame-header]", { timeout: 60_000 });
  return { page, close: () => context.close() };
}
/** Players finish, and one loses their last life where the game has one: the ticker's own ears, never its state. */
const news = async (page: Page, slots: number[]) =>
  page.evaluate(async (slots) => {
    const { tickerHear } = (await import(/* @vite-ignore */ "/src/lib/live/ticker/store.ts" as string)) as typeof import("../src/lib/live/ticker/store");
    const h = (window as unknown as { __harness: { room: { duel: { current_round: number } }; update: (c: (r: { players: { player_slot: number; submitted_round?: number }[] }) => void) => void } }).__harness;
    for (const s of slots) tickerHear({ k: String(s), t: Date.now(), o: 1 }, Date.now());
    h.update((r) => r.players.forEach((p) => slots.includes(p.player_slot) && (p.submitted_round = h.room.duel.current_round)));
  }, slots);
/** Lets the stopped page draw: a few frames of its own time, with real time for what loads and lays out. */
async function frames(page: Page, n = 4, ms = 34): Promise<void> {
  for (let i = 0; i < n; i++) {
    await page.clock.runFor(ms);
    await page.waitForTimeout(25);
  }
}
const hide = (page: Page, css: string) => page.addStyleTag({ content: css });

async function one(browser: Browser, origin: string, type: PuzzleType): Promise<void> {
  const { page, close } = await open(browser, origin, type);
  try {
    await page.waitForTimeout(600);
    const kept = hasTickerRoom(type, 375, 667);
    if (kept) {
      await page.waitForSelector("[data-event-ticker]", { timeout: 20_000 });
      await news(page, [2]);
      await page.waitForTimeout(700);
      await news(page, [2, 3, 4]);
      await page.waitForTimeout(1500);
    } else {
      // Nothing is drawn, so nothing is covered. `--report` measures what a blank strip would do.
      check((await page.locator("[data-event-ticker]").count()) === 0, `${type}: no room, so no strip`);
      if (!REPORT) return;
      await page.evaluate(() => { const s = document.createElement("div"); s.id = "blank-strip"; s.style.cssText = "height:30px;flex:none"; document.querySelector("[data-game-frame-header]")!.after(s); });
      await page.waitForTimeout(300);
    }
    for (const [w, h] of SIZES) {
      const id = `${type} ${w}x${h}`;
      if (kept && !hasTickerRoom(type, w, h) && !argv.some((a) => a.startsWith("--sizes="))) continue;
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(500);
      // A line stays six seconds: on a busy machine one size's pictures outlast them, so each later size has news of its own.
      const turn = SIZES.findIndex(([x, y]) => x === w && y === h);
      if (kept && turn > 0) {
        await news(page, [3 + 2 * turn, 4 + 2 * turn]);
        await page.waitForSelector("[data-tick]:not([data-gone])", { timeout: 20_000 }).catch(() => null);
        await page.waitForTimeout(700);
      }
      await freezeClock(page);
      await frames(page);
      // Every slide and fade has run to its end: on a busy machine that takes longer than its 280 ms.
      await page.waitForFunction(() => (document.querySelector("[data-event-ticker]")?.getAnimations({ subtree: true }) ?? []).every((a) => a.playState === "finished"), undefined, { polling: 50, timeout: 20_000 });
      const on = (await page.evaluate(look)) as Seen;
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${type}-${w}x${h}.png` });
      // The header is left out of the pictures: its clock ring moves by itself (as in the signed proof).
      const head = await hide(page, "[data-game-frame-header] * { visibility: hidden !important }");
      const lit = await pic(await page.screenshot());
      const calm = await hide(page, ".tick > * { visibility: hidden !important }");
      const bare = await pic(await page.screenshot());
      const again = kept ? await pic(await page.screenshot()) : bare;
      await calm.evaluate((e) => (e as Element).remove());
      if (kept) {
        const back = await pic(await page.screenshot());
        const s = on.strip!;
        const d = differ(lit, bare, again, back);
        check(d.n > 0 && d.top >= s.y - 0.5 && d.bottom < s.y + s.h, `${id}: the lines change pixels only inside the strip (rows ${d.top} to ${d.bottom}, strip ${s.y} to ${s.y + s.h})`);
        check(Math.abs(s.y - (on.head.y + on.head.h)) < 1 && s.h === 30 && s.x <= 0.5 && s.x + s.w >= w - 0.5 && on.region.y >= s.y + s.h - 0.5, `${id}: header, strip, game: one under the other, edge to edge`);
        const under = [...on.taps, ...(on.arena ? [on.arena] : [])].filter((b) => b.w > 0 && b.h > 0 && b.y < s.y + s.h - 0.5 && b.y + b.h > s.y + 0.5);
        check(under.length === 0, `${id}: nothing tapped or played is under it (${under.map((b) => b.t).slice(0, 3).join(", ") || "none"})`);
        check(on.lines.length > 0 && on.lines.every((l) => l.x >= -0.5 && l.x + l.w <= w + 0.5 && l.px >= 10 && !l.cut && !l.text.includes("…")), `${id}: every line whole, 10 px or more (${on.lines.map((l) => `${l.text} ${l.px}px ${Math.round(l.x)}..${Math.round(l.x + l.w)}`).join(" | ") || "no line"})`);
      }
      // The same instant without the strip.
      const away = await hide(page, ".tick, #blank-strip { display: none !important }");
      await page.waitForTimeout(120);
      await frames(page, 1, 17);
      const off = (await page.evaluate(look)) as Seen;
      const without = await pic(await page.screenshot());
      const shrunk = off.taps.length === on.taps.length ? off.taps.filter((b, i) => b.w > 6 && b.w < w * 0.9 && (b.w - on.taps[i]!.w > PIECE_PX || b.h - on.taps[i]!.h > PIECE_PX)) : [];
      let share = sameSize(without, Math.round(off.region.y), bare, Math.round(on.region.y));
      let control = 1;
      if (share < SAME_SHARE) {
        // A world that moves between the two pictures: judged beside the same step with the strip in both.
        const from = Math.round(on.region.y);
        share = scrolled(without, Math.round(off.region.y), bare, from);
        await away.evaluate((e) => (e as Element).remove());
        await page.waitForTimeout(120);
        await frames(page, 1, 17);
        const one = await pic(await page.screenshot());
        await page.waitForTimeout(120);
        await frames(page, 1, 17);
        control = scrolled(await pic(await page.screenshot()), from, one, from);
      }
      if (REPORT) console.log(`  ${id}: ${(share * 100).toFixed(0)} % of blocks unscaled${control < 1 ? ` (its own movement alone: ${(control * 100).toFixed(0)} %)` : ""}, ${shrunk.length} pieces smaller${shrunk[0] ? ` (${shrunk[0].t} ${shrunk[0].w.toFixed(0)}x${shrunk[0].h.toFixed(0)})` : ""}`);
      if (kept) {
        check(shrunk.length === 0, `${id}: nothing tapped is smaller (${shrunk.slice(0, 2).map((b) => `${b.t} was ${b.w.toFixed(0)}x${b.h.toFixed(0)}`).join(", ") || "none"})`);
        check(share >= Math.min(SAME_SHARE, control * MOVING_SHARE), `${id}: the game is drawn the same size (${(share * 100).toFixed(0)} % of its picture found unscaled${control < 1 ? `; its own movement alone ${(control * 100).toFixed(0)} %` : ""})`);
      }
      await page.evaluate(() => document.querySelectorAll("style").forEach((e) => e.textContent!.includes("#blank-strip") && e.remove()));
      await head.evaluate((e) => (e as Element).remove());
      await page.clock.resume();
    }
  } catch (e) {
    check(false, `${type}: ${String((e as Error).message ?? e).split("\n")[0]}`);
  } finally {
    await close();
  }
}

const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const given = argv.find((a) => a.startsWith("--origin="))?.slice(9);
const games = ONLY.length ? (ONLY as PuzzleType[]) : partOf([...ACTIVE_PUZZLE_TYPES] as PuzzleType[], argv);
const server = given ? { origin: given, close: async () => undefined } : await startSafeAreaServer({ cacheDir: `node_modules/.vite-event-ticker-${games[0]}`, buildId: "event-ticker-room-check" });
const browser = await chromium.launch({ executablePath: CHROMIUM });

const queue = [...games];
await Promise.all([0, 1].map(async () => { for (let t; (t = queue.shift()); ) await one(browser, server.origin, t); }));
await browser.close();
await server.close();
const withStrip = games.filter((t) => hasTickerRoom(t, 375, 667)).length;
console.log(`event-ticker-room-check: ${passes} passed, ${failures.length} failed (${withStrip} games with the ticker, ${games.length - withStrip} without)`);
if (failures.length) {
  console.log("FAIL");
  process.exit(1);
}
console.log("PASS event-ticker-room-check: nothing covered, no board smaller");
process.exit(0);
