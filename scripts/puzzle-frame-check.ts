/**
 * The puzzle frame (the game redesign's foundation, 14 Dec 2026; components/frame/PuzzleFrame.tsx, lib/frame/
 * puzzleFrame.ts, polish-layout/puzzle-frame.css): Joe's six signed-off galleries put one big figure in one place at the
 * top of the play space, the board centred between it and the controls, and the category's colour all the way down.
 *
 * 1. planCentre (pure): the group lands centred in its space (within 1 px), the slot shows only with room for it and
 *    its gaps, a group never moves past the slot or the controls, and a group taller than its space stays put.
 * 2. Headless Chromium, practice rounds of a dozen games across the six categories at 375×667 and 390×844. Fails unless:
 *    - the board group (everything the stage draws above its controls, and the board's tray) sits centred between the
 *      slot's foot (or the play space's top) and the controls (or the column's foot): the gaps above and below within
 *      8 px of each other, or the group fills the space and was left where its stage put it;
 *    - the slot, where it shows, is at the same place and size in every game: the play space's top, 12 px in, 72 px tall,
 *      and covers nothing the stage draws;
 *    - a game whose signed picture has no centred board sits where that picture puts it, its controls 16 px or more above
 *      the bottom (signed-places.ts);
 *    - no figure in the slot shows anywhere else on screen (the same figure never twice);
 *    - the screen's colour 70 px above the bottom (just above the home-bar strip) is the category's, not near-black;
 *    - (390×844) the frame's default win and loss play on the board's own box, end lit (never hidden), and under
 *      reduced motion play the short fade to the same held state; the win lights the board's edge (WIN_LIGHT brighter
 *      on average along the 3 px ring it is drawn as: Joe, 15 Dec 2026, the edge only, never the board itself) and a
 *      glow shows just above the board (WIN_GLOW), and the win's edge and the loss's never look alike.
 *
 *   bun scripts/puzzle-frame-check.ts [game ids…]
 */
import { existsSync } from "node:fs";
import type { Browser, Page } from "playwright";

import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { FIGURE_GAP, FIGURE_SLOT_H, planCentre } from "../src/lib/frame/puzzleFrame";
import { probeFrame as probe } from "./puzzle-frame-lib";
import mazeEnds from "./shots/round-ends/maze";
import { SIGNED_PLACE, signedPlace } from "./signed-places";
import { startSafeAreaServer } from "./safe-area-server";
import { SIGNED_FINISH } from "./signed-finish";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen } from "./theme-screens";

const failures: string[] = [];

// ------------------------------------------------------------------ 1. planCentre
{
  const cases: { regionTop: number; bottomLimit: number; groupTop: number; groupBottom: number; hasFigure: boolean }[] = [];
  for (let i = 0; i < 400; i++) {
    const regionTop = 60 + ((i * 37) % 60);
    const space = 200 + ((i * 53) % 600);
    const height = 40 + ((i * 97) % (space + 80));
    const groupTop = regionTop + ((i * 13) % Math.max(1, space - Math.min(space, height) + 1));
    cases.push({ regionTop, bottomLimit: regionTop + space, groupTop, groupBottom: groupTop + height, hasFigure: i % 3 !== 0 });
  }
  for (const c of cases) {
    const plan = planCentre(c);
    const height = c.groupBottom - c.groupTop;
    const space = c.bottomLimit - c.regionTop;
    const wantSlot = c.hasFigure && space - height >= FIGURE_SLOT_H + 2 * FIGURE_GAP;
    if (plan.slot !== wantSlot) failures.push(`planCentre ${JSON.stringify(c)}: slot ${plan.slot}, wanted ${wantSlot}`);
    const top = c.regionTop + (plan.slot ? FIGURE_SLOT_H : 0);
    const room = c.bottomLimit - top;
    if (height >= room) {
      if (plan.shift !== 0) failures.push(`planCentre ${JSON.stringify(c)}: a group that fills its space moved ${plan.shift}`);
      continue;
    }
    const above = c.groupTop + plan.shift - top;
    const below = c.bottomLimit - (c.groupBottom + plan.shift);
    if (above < 0 || below < 0) failures.push(`planCentre ${JSON.stringify(c)}: moved past its space (${above}, ${below})`);
    else if (Math.abs(above - below) > 1) failures.push(`planCentre ${JSON.stringify(c)}: not centred (${above} above, ${below} below)`);
  }
}

// ------------------------------------------------------------------ 2. the live frame
/** One or more of each category, grid, keypad, pad, drag and no-controls boards. */
const GAMES = ["sudoku", "tents", "kakuro", "numpyramid", "target", "wordsearch", "strikeout", "wordslide", "swapword", "wordhunt", "maze", "flow", "nonogram", "unblock", "numhunt"];
/** Games whose signed December 2026 picture does not centre the board under a tray: each is held to its own picture in the
    centring line's place (signed-places.ts). */
const PLACED = ["wordslide", "swapword", "wordhunt", "unblock", "maze"];
/** The two with no tray for the frame's own finish to be drawn on: their own win is played for real and checked instead. */
const OWN_FINISH: Record<string, (page: Page, puzzle: never) => Promise<void>> = {
  unblock: async (page, puzzle) => (await import("./shots/round-ends/_patternB")).gridlock(page, puzzle),
  maze: async (page, puzzle) => mazeEnds.win.play!({ page, puzzle, wait: (ms) => page.waitForTimeout(ms) }),
};
/** Games whose signed picture stands the board above the middle: by how much less room it has above than below (px). It is
    held to that, not to the middle. Tents and Trees' field "stands at the signed height" (docs/build-dec-2026/differences/tents.md). */
const SIGNED_RISE: Readonly<Record<string, number>> = { tents: 13 };
const SIZES: [number, number][] = [
  [375, 667],
  [390, 844],
];
/** How far apart the gaps above and below the board group may be (px): the frame centres within 1 px; the rest is how
    this check reads drawn boxes (a control's own padding, a tray's rounding). */
const CENTRE_SLACK = 8;
/** How much brighter (mean, 0–255) the win must make the board's edge, and the band just above the board. */
const WIN_LIGHT = 12;
const WIN_GLOW = 10;

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const games = only.length ? only : GAMES;
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}

/** The mean brightness (0–255) of a part of the page. */
async function meanLight(page: Page, clip: { x: number; y: number; width: number; height: number }): Promise<number> {
  const { createCanvas, loadImage } = await import("@napi-rs/canvas");
  const img = await loadImage(await page.screenshot({ clip }));
  const c = createCanvas(img.width, img.height);
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, img.width, img.height).data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) sum += 0.2126 * d[i]! + 0.7152 * d[i + 1]! + 0.0722 * d[i + 2]!;
  return sum / (d.length / 4);
}

type Shot = { width: number; height: number; data: Uint8ClampedArray };
/** The whole screen's pixels (one a CSS px). */
async function screen(page: Page): Promise<Shot> {
  const { createCanvas, loadImage } = await import("@napi-rs/canvas");
  const img = await loadImage(await page.screenshot({ scale: "css" }));
  const g = createCanvas(img.width, img.height).getContext("2d");
  g.drawImage(img, 0, 0);
  return { width: img.width, height: img.height, data: g.getImageData(0, 0, img.width, img.height).data };
}
/** The mean brightness of the finish's own ring: the EDGE px just outside a box, on its straight sides (what is on screen of it). */
const EDGE = 3;
const EDGE_CORNER = 24;
function edgeLight(shot: Shot, box: { x: number; y: number; w: number; h: number }): number {
  let [sum, n] = [0, 0];
  const add = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= shot.width || y >= shot.height) return;
    const i = (y * shot.width + x) * 4;
    sum += 0.2126 * shot.data[i]! + 0.7152 * shot.data[i + 1]! + 0.0722 * shot.data[i + 2]!;
    n++;
  };
  const [l, t, r, b] = [Math.round(box.x), Math.round(box.y), Math.round(box.x + box.w), Math.round(box.y + box.h)];
  for (let d = 0; d < EDGE; d++) {
    for (let x = l + EDGE_CORNER; x < r - EDGE_CORNER; x++) (add(x, t - 1 - d), add(x, b + d));
    for (let y = t + EDGE_CORNER; y < b - EDGE_CORNER; y++) (add(l - 1 - d, y), add(r + d, y));
  }
  return n ? sum / n : 0;
}

/** How much a game's own win must move its board (mean change a channel, 0–255) in its first second; a still board reads 0. */
const OWN_MOVE = 1;
/** The longest its performance box may take to arrive after the win (ms): the finish (at most 4 s) and the box's own entry. */
const OWN_BOX_MS = 6000;
/** A game's own win, solved for real: it moves on the play screen, the frame's finish stays off it, then the box arrives. */
async function ownFinish(page: Page, game: string): Promise<string[]> {
  const wrong: string[] = [];
  await OWN_FINISH[game]!(page, withSeededRandom(41, () => generatePuzzle(game as never)) as never);
  const first = await screen(page);
  await page.waitForTimeout(1000);
  const then = await screen(page);
  const on = await page.evaluate((board) => ({ board: Boolean(document.querySelector(`[data-game-stage] ${board}`)), shared: Boolean(document.querySelector("[data-board-finish-fx]")), box: Boolean(document.querySelector("[data-round-end-box]")) }), SIGNED_PLACE[game]!.board);
  let moved = 0;
  for (let i = 0; i < then.data.length; i++) moved += Math.abs(then.data[i]! - first.data[i]!);
  moved /= then.data.length;
  if (!on.board) wrong.push("its win left the play screen");
  if (on.box) wrong.push("the box covered its win within a second");
  if (on.shared) wrong.push("the frame's own finish is drawn over the game's");
  if (moved < OWN_MOVE) wrong.push(`its own win moves the board only ${moved.toFixed(2)} (want ${OWN_MOVE}+)`);
  const came = await page.locator("[data-round-end-box]").waitFor({ state: "attached", timeout: OWN_BOX_MS }).then(() => true, () => false);
  if (!came) wrong.push(`no performance box ${OWN_BOX_MS / 1000} s after its win`);
  return wrong;
}

async function colourAt(page: Page, x: number, y: number): Promise<[number, number, number]> {
  const { createCanvas, loadImage } = await import("@napi-rs/canvas");
  const png = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
  const img = await loadImage(png);
  const c = createCanvas(1, 1);
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, 1, 1).data;
  return [d[0]!, d[1]!, d[2]!];
}

const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-puzzle-frame", buildId: "puzzle-frame-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser: Browser = await chromium.launch({ executablePath: CHROMIUM });
const slots = new Map<string, string>();
let draws = 0;
let finishes = 0;
try {
  for (const game of games) {
    const pub = splitPuzzle(withSeededRandom(41, () => generatePuzzle(game as never))).pub;
    const [w0, h0] = SIZES[0]!;
    const { context, page } = await openThemeScreen(
      browser,
      server.origin,
      {
        name: game,
        mode: "practice",
        search: { page: game },
        plain: true,
        go: async (p) => {
          await p.locator("[data-game-page-play]").first().click({ timeout: 30_000 });
          await p.locator("[data-game-stage]").waitFor({ timeout: 30_000 });
          await p.locator(game === "maze" ? "[data-maze-garden]" : "[data-game-tray][data-placed]").waitFor({ state: "attached", timeout: 30_000 });
          await p.waitForTimeout(1500);
        },
      },
      { name: `${w0}x${h0}`, w: w0, h: h0, scale: 1 },
      async (ctx) => {
        await ctx.addInitScript(
          ([g, p]) => {
            let held: { puzzles?: Record<string, unknown> } | undefined;
            Object.defineProperty(window, "__harness", {
              configurable: true,
              get: () => held,
              set: (v) => {
                held = v;
                if (held?.puzzles) held.puzzles[g as string] = p;
              },
            });
          },
          [game, pub] as const,
        );
      },
    );
    for (const [w, h] of SIZES) {
      const where = `${game} at ${w}×${h}`;
      try {
        if (w !== w0 || h !== h0) {
          await page.setViewportSize({ width: w, height: h });
          await page.waitForTimeout(800);
        }
        const s = await page.evaluate(probe);
        if (!s.region) {
          failures.push(`${where}: no game region`);
          continue;
        }
        const above = s.groupTop - s.topLimit;
        const below = s.bottomLimit - s.groupBottom - (SIGNED_RISE[game] ?? 0);
        const fills = s.groupBottom - s.groupTop >= s.bottomLimit - s.topLimit - CENTRE_SLACK;
        if (PLACED.includes(game)) failures.push(...(await signedPlace(page, game, w, h, pub as { cells?: unknown[]; cols?: number })).map((f) => `${where}: ${f}`));
        else if (!fills && Math.abs(above - below) > CENTRE_SLACK)
          failures.push(`${where}: the board is not centred (${above.toFixed(0)} px above it, ${below.toFixed(0)} px below)`);
        if (s.slot) {
          // Its top: the play space's, or the foot of a row the stage lays over its column's top.
          const at = s.slot.top - (s.slotTopRow !== null && Math.abs(s.slot.top - s.slotTopRow) <= 1 ? s.slotTopRow : s.region.top);
          const place = `${at.toFixed(0)},${(s.slot.left - s.region.left).toFixed(0)},${(s.slot.bottom - s.slot.top).toFixed(0)}`;
          slots.set(where, place);
          if (place !== "0,12,72") failures.push(`${where}: the figure slot is at ${place} (top, left, height), not 0,12,72`);
          if (s.covers.length) failures.push(`${where}: the figure slot covers ${s.covers.slice(0, 3).join(", ")}`);
          if (!s.slotFigures.length) failures.push(`${where}: the figure slot shows with nothing in it`);
        }
        if (s.stripCovers.length) failures.push(`${where}: the count strip covers ${s.stripCovers.slice(0, 3).join(", ")}`);
        if (s.twice.length) failures.push(`${where}: ${s.twice.join(", ")} shows twice on screen`);
        // Down to the home-bar strip (its last 50 px meet the screen's edge colour, as on every screen).
        const [r, g, b] = await colourAt(page, 2, h - 70);
        if (Math.max(r, g, b) < 28) failures.push(`${where}: the screen is near-black 70 px above the bottom (rgb ${r}, ${g}, ${b})`);
        draws++;
      } catch (e) {
        failures.push(`${where}: harness: ${String((e as Error).message ?? e).split("\n")[0]}`);
      }
    }
    if (game in OWN_FINISH) {
      try {
        failures.push(...(await ownFinish(page, game)).map((f) => `${game}: ${f}`));
        finishes++;
      } catch (e) {
        failures.push(`${game}: own finish: ${String((e as Error).message ?? e).split("\n")[0]}`);
      }
      await context.close();
      continue;
    }
    // The finishes, on the last size drawn.
    // A game that draws its own signed finish is won and lost for real in signed-finish-check instead (25 Dec 2026).
    if (game in SIGNED_FINISH) {
      await context.close();
      continue;
    }
    try {
      const fx = async (kind: "win" | "loss", wait: number) => {
        const ms = await page.evaluate(([k, t]) => {
          const play = (window as unknown as { __duelzBoardFinish?: (kind: string, type: string) => number }).__duelzBoardFinish;
          return play ? play(k as string, t as string) : -1;
        }, [kind, game] as const);
        await page.waitForTimeout(wait);
        const seen = await page.evaluate(() => {
          const el = document.querySelector<HTMLElement>("[data-board-finish-fx]");
          const tray = document.querySelector("[data-game-tray][data-placed]")?.getBoundingClientRect();
          if (!el) return null;
          const r = el.getBoundingClientRect();
          return {
            kind: el.getAttribute("data-board-finish-fx"),
            reduced: el.hasAttribute("data-reduced"),
            opacity: Number(getComputedStyle(el).opacity),
            box: { x: r.left, y: r.top, w: r.width, h: r.height },
            off: tray ? Math.max(Math.abs(r.left - tray.left), Math.abs(r.top - tray.top), Math.abs(r.right - tray.right), Math.abs(r.bottom - tray.bottom)) : 99,
          };
        });
        return { ms, seen };
      };
      // The win is unmistakable (Joe, 14 Dec 2026; the edge only, 15 Dec): the board's edge lights gold with a glow round it; the loss's edge is red.
      const box = await page.evaluate(() => {
        const t = document.querySelector("[data-game-tray][data-placed]")?.getBoundingClientRect();
        return t ? { x: t.left, y: t.top, w: t.width, h: t.height } : null;
      });
      const band = box && box.y > 30 ? { x: box.x + box.w * 0.25, y: box.y - 22, width: box.w * 0.5, height: 14 } : null;
      const before = box ? { screen: await screen(page), round: band ? await meanLight(page, band) : 0 } : null;
      const win = await fx("win", 1500);
      if (before && box) {
        // Read where the light is drawn (its own box), or round the board when nothing was drawn.
        const at = win.seen?.box ?? box;
        const lit = edgeLight(await screen(page), at);
        const unlit = edgeLight(before.screen, at);
        if (lit - unlit < WIN_LIGHT) failures.push(`${game}: the win lights the board's edge only ${(lit - unlit).toFixed(1)} brighter (want ${WIN_LIGHT}+)`);
        if (band) {
          const glow = await meanLight(page, band);
          if (glow - before.round < WIN_GLOW) failures.push(`${game}: the win's glow round the board is only ${(glow - before.round).toFixed(1)} brighter (want ${WIN_GLOW}+)`);
        }
        await fx("loss", 1200);
        const lost = edgeLight(await screen(page), at);
        if (lit - lost < WIN_LIGHT) failures.push(`${game}: the win and the loss look alike on the board's edge (${lit.toFixed(1)} against ${lost.toFixed(1)})`);
      }
      if (win.ms < 0) failures.push(`${game}: no finish hook on the page`);
      else if (!win.seen) failures.push(`${game}: the win drew nothing on the board`);
      else {
        if (win.seen.kind !== "win" || win.seen.opacity < 0.99) failures.push(`${game}: the win ended ${win.seen.kind} at opacity ${win.seen.opacity}`);
        if (win.seen.off > 1) failures.push(`${game}: the win is ${win.seen.off.toFixed(1)} px off the board's box`);
      }
      await page.emulateMedia({ reducedMotion: "reduce" });
      const calm = await fx("win", 500);
      if (!calm.seen || calm.seen.kind !== "win" || !calm.seen.reduced || calm.seen.opacity < 0.99)
        failures.push(`${game}: the reduced-motion win ended ${calm.seen?.kind ?? "absent"}${calm.seen?.reduced ? "" : " (not reduced)"} at opacity ${calm.seen?.opacity}`);
      if (calm.ms > 300) failures.push(`${game}: the reduced-motion win runs ${calm.ms} ms`);
      const loss = await fx("loss", 500);
      if (!loss.seen) failures.push(`${game}: the loss drew nothing on the board`);
      else if (loss.seen.kind !== "loss" || !loss.seen.reduced || loss.seen.opacity < 0.99)
        failures.push(`${game}: the reduced-motion loss ended ${loss.seen.kind}${loss.seen.reduced ? "" : " (not reduced)"} at opacity ${loss.seen.opacity}`);
      if (loss.ms > 300) failures.push(`${game}: the reduced-motion loss runs ${loss.ms} ms`);
      await page.emulateMedia({ reducedMotion: "no-preference" });
      finishes++;
    } catch (e) {
      failures.push(`${game}: finish harness: ${String((e as Error).message ?? e).split("\n")[0]}`);
    }
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}

if (process.argv.includes("--report")) for (const [k, v] of slots) console.log(`  ${k}: slot ${v}`);
if (failures.length) {
  for (const f of failures) console.log(`  ${f}`);
  console.log(`FAIL: puzzle-frame-check: ${failures.length} problem(s)`);
  process.exit(1);
}
console.log(
  `PASS: puzzle-frame-check: planCentre on 400 spaces; ${games.length} games × ${SIZES.length} sizes (${draws} draws, ${slots.size} with the figure slot): the board centred (or at its signed place), the slot in one place and size, no figure twice, the category's colour to the foot; the default win and loss on the board, with reduced motion, and Gridlock's and Labyrinth's own win (${finishes} games).`,
);
process.exit(0);
