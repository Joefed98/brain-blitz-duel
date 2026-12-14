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
 *    - no figure in the slot shows anywhere else on screen (the same figure never twice);
 *    - the screen's colour 70 px above the bottom (just above the home-bar strip) is the category's, not near-black;
 *    - (390×844) the frame's default win and loss play on the board's own box, end lit (never hidden), and under
 *      reduced motion play the short fade to the same held state.
 *
 *   bun scripts/puzzle-frame-check.ts [game ids…]
 */
import { existsSync } from "node:fs";
import type { Browser } from "playwright";

import { generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { FIGURE_GAP, FIGURE_SLOT_H, planCentre } from "../src/lib/frame/puzzleFrame";
import { probeFrame as probe } from "./puzzle-frame-lib";
import { startSafeAreaServer } from "./safe-area-server";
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
const GAMES = ["sudoku", "tents", "kakuro", "numpyramid", "equation", "wordsearch", "strikeout", "wordslide", "maze", "flow", "nonogram", "unblock", "numhunt"];
const SIZES: [number, number][] = [
  [375, 667],
  [390, 844],
];
/** How far apart the gaps above and below the board group may be (px): the frame centres within 1 px; the rest is how
    this check reads drawn boxes (a control's own padding, a tray's rounding). */
const CENTRE_SLACK = 8;

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const games = only.length ? only : GAMES;
const CHROMIUM = CHROMIUM_PATHS.find((p): p is string => Boolean(p && existsSync(p)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}

async function colourAt(page: import("playwright").Page, x: number, y: number): Promise<[number, number, number]> {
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
          await p.locator("[data-game-tray][data-placed]").waitFor({ state: "attached", timeout: 30_000 });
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
        const below = s.bottomLimit - s.groupBottom;
        const fills = s.groupBottom - s.groupTop >= s.bottomLimit - s.topLimit - CENTRE_SLACK;
        if (!fills && Math.abs(above - below) > CENTRE_SLACK)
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
        if (s.twice.length) failures.push(`${where}: ${s.twice.join(", ")} shows twice on screen`);
        // Down to the home-bar strip (its last 50 px meet the screen's edge colour, as on every screen).
        const [r, g, b] = await colourAt(page, 2, h - 70);
        if (Math.max(r, g, b) < 28) failures.push(`${where}: the screen is near-black 70 px above the bottom (rgb ${r}, ${g}, ${b})`);
        draws++;
      } catch (e) {
        failures.push(`${where}: harness: ${String((e as Error).message ?? e).split("\n")[0]}`);
      }
    }
    // The finishes, on the last size drawn.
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
            off: tray ? Math.max(Math.abs(r.left - tray.left), Math.abs(r.top - tray.top), Math.abs(r.right - tray.right), Math.abs(r.bottom - tray.bottom)) : 99,
          };
        });
        return { ms, seen };
      };
      const win = await fx("win", 1500);
      if (win.ms < 0) failures.push(`${game}: no finish hook on the page`);
      else if (!win.seen) failures.push(`${game}: the win drew nothing on the board`);
      else {
        if (win.seen.kind !== "win" || win.seen.opacity < 0.99) failures.push(`${game}: the win ended ${win.seen.kind} at opacity ${win.seen.opacity}`);
        if (win.seen.off > 1) failures.push(`${game}: the win is ${win.seen.off.toFixed(1)} px off the board's box`);
      }
      await page.emulateMedia({ reducedMotion: "reduce" });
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
  for (const f of failures.slice(0, 40)) console.log(`  ${f}`);
  console.log(`FAIL: puzzle-frame-check: ${failures.length} problem(s)`);
  process.exit(1);
}
console.log(
  `PASS: puzzle-frame-check: planCentre on 400 spaces; ${games.length} games × ${SIZES.length} sizes (${draws} draws, ${slots.size} with the figure slot): the board centred, the slot in one place and size, no figure twice, the category's colour to the foot; the default win and loss on the board, with reduced motion (${finishes} games).`,
);
process.exit(0);
