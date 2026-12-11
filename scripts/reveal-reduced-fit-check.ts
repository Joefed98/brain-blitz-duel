/**
 * reveal-reduced-fit-check (look fix M17, Dec 2026; motion audit M17): with Reduce Motion on, the room reveal's answer
 * board is the size it has in full motion. Under Reduce Motion the global rule gives every element a 0.01 ms transition
 * on every property, so the fit's own transform and margin read back as the value they had a frame before and the
 * search settled on 0.5 or the 1.8 maximum (a board half size, or twice its size and cut at the screen's edges).
 * Each of the sampled puzzles' room answer reveals is drawn at 375x667 and 390x844 at a stored 176 and a stored 200,
 * with and without Reduce Motion; the largest answer board (found as answer-board-size-check finds it) is measured
 * once it has settled and must be the same size (0.5 px), stay inside the screen's sides and keep its place on a
 * refit (a nudge of the solution switch).
 *
 *   bun scripts/reveal-reduced-fit-check.ts [types…]
 */
import { existsSync } from "node:fs";

import { ACTIVE_PUZZLE_TYPES, puzzleInfo } from "../src/lib/duel/catalogue";
import { startSafeAreaServer } from "./safe-area-server";
import { CHROMIUM_PATHS, fixThemeClock, openThemeScreen, room, type ThemeScreen, type ThemeViewport } from "./theme-screens";

const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const all = ACTIVE_PUZZLE_TYPES.filter((t) => puzzleInfo(t).category !== "arcade");
// Box Six, Topsy-Turvy, Roundabout and Loopline: reveals whose layout is the same with and without motion. (Pipeline's
// and Counterweight's reveals lay their board out differently once their entrance animations are gone, a layout of
// their own, so only a stable, in-screen board is asked of them: pass them by name to see.)
const types = only.length ? only : ["sudoku", "gravity", "letterwheel", "fences"].filter((t) => all.includes(t as never));
const SIZES: ThemeViewport[] = [
  { name: "375x667", w: 375, h: 667 },
  { name: "390x844", w: 390, h: 844 },
];
const SCORES = [176, 200];

const CHROMIUM = CHROMIUM_PATHS.find((path): path is string => Boolean(path && existsSync(path)));
if (!CHROMIUM) {
  console.log("FAIL: environment: no Chromium (set PLAYWRIGHT_CHROMIUM)");
  process.exit(1);
}
const server = await startSafeAreaServer({ cacheDir: "node_modules/.vite-board-size", buildId: "reveal-reduced-fit-check" });
fixThemeClock();
const { chromium } = await import("playwright");
const browser = await chromium.launch({ executablePath: CHROMIUM });
const failures: string[] = [];
let drawn = 0;

type Board = { w: number; h: number; left: number; right: number; width: number } | null;
const readBoard = (page: import("playwright").Page): Promise<Board> =>
  page.evaluate(() => {
    const card = document.querySelector<HTMLElement>(".answer-reveal-content");
    if (!card) return null;
    const shown = (el: Element) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return cs.display !== "none" && cs.visibility !== "hidden" && r.width > 0 && r.height > 0;
    };
    const shortCells = (el: Element) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) if ((n.textContent ?? "").split(/\s+/).some((run) => run.length > 3)) return false;
      return true;
    };
    const boards: DOMRect[] = [];
    const walk = (el: Element) => {
      for (const child of Array.from(el.children)) {
        if (!shown(child)) continue;
        const r = child.getBoundingClientRect();
        const cs = getComputedStyle(child);
        const big = r.width >= 56 && r.height >= 56;
        const board = child.hasAttribute("data-reveal-board") || (/^(CANVAS|svg|IMG)$/i.test(child.tagName) && r.height >= 56) || (big && (cs.display === "grid" || cs.display === "inline-grid") && shortCells(child));
        if (board) boards.push(r);
        else walk(child);
      }
    };
    walk(card);
    const largest = boards.reduce<DOMRect | null>((a, b) => (!a || b.width * b.height > a.width * a.height ? b : a), null);
    return largest ? { w: Math.round(largest.width * 100) / 100, h: Math.round(largest.height * 100) / 100, left: Math.round(largest.left * 10) / 10, right: Math.round(largest.right * 10) / 10, width: window.innerWidth } : null;
  });

async function settled(page: import("playwright").Page): Promise<Board> {
  await page.waitForFunction(() => !document.querySelector("[data-reveal-waiting]"), null, { timeout: 15_000 }).catch(() => undefined);
  let last = await readBoard(page);
  let same = 0;
  for (let i = 0; i < 24 && same < 3; i++) {
    await page.waitForTimeout(250);
    const next = await readBoard(page);
    same = JSON.stringify(next) === JSON.stringify(last) ? same + 1 : 0;
    last = next;
  }
  return last;
}

async function one(type: string, viewport: ThemeViewport, score: number, reduced: boolean): Promise<{ board: Board; refit: Board }> {
  const screen: ThemeScreen = { name: `${type} reveal`, mode: "room", room: room("in_progress", "reveal", { puzzleType: type, answer: "", scores: (slot: number) => (slot === 1 ? score : 120 - slot) }), waitMs: 0, plain: true };
  const { context, page } = await openThemeScreen(browser, server.origin, screen, { ...viewport, reducedMotion: reduced });
  try {
    const board = await settled(page);
    // A refit (the fit runs again when the solution switch or the box changes) must land on the same size.
    await page.evaluate(() => {
      const sw = document.querySelector("[data-solution-switch]");
      if (sw) sw.setAttribute("data-solution-view", sw.getAttribute("data-solution-view") === "yours" ? "solution" : "yours");
    });
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      const sw = document.querySelector("[data-solution-switch]");
      if (sw) sw.setAttribute("data-solution-view", "solution");
    });
    await page.waitForTimeout(400);
    return { board, refit: await readBoard(page) };
  } finally {
    await context.close();
  }
}

try {
  for (const type of types)
    for (const viewport of SIZES)
      for (const score of SCORES) {
        const key = `${type} ${viewport.name} ${score}`;
        try {
          const full = await one(type, viewport, score, false);
          const reduced = await one(type, viewport, score, true);
          drawn += 2;
          if (!full.board || !reduced.board) {
            failures.push(`${key}: no answer board drawn (${full.board ? "" : "full motion "}${reduced.board ? "" : "reduced motion"})`);
            continue;
          }
          const dw = Math.abs(full.board.w - reduced.board.w);
          const dh = Math.abs(full.board.h - reduced.board.h);
          if (dw > 0.5 || dh > 0.5) failures.push(`${key}: under Reduce Motion the board is ${reduced.board.w}×${reduced.board.h}, in full motion ${full.board.w}×${full.board.h}`);
          if (reduced.board.left < -0.5 || reduced.board.right > reduced.board.width + 0.5) failures.push(`${key}: under Reduce Motion the board runs past the screen's sides (${reduced.board.left} to ${reduced.board.right} of ${reduced.board.width})`);
          if (reduced.refit && (Math.abs(reduced.refit.w - reduced.board.w) > 0.5 || Math.abs(reduced.refit.h - reduced.board.h) > 0.5)) failures.push(`${key}: a refit under Reduce Motion lands on ${reduced.refit.w}×${reduced.refit.h}, not ${reduced.board.w}×${reduced.board.h}`);
        } catch (error) {
          failures.push(`${key}: ${(error as Error).message.split("\n")[0]}`);
        }
      }
} finally {
  await browser.close();
  await server.close();
}

if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`FAIL reveal-reduced-fit-check: ${failures.length} problem(s) in ${drawn} reveals`);
  process.exit(1);
}
console.log(`PASS reveal-reduced-fit-check: ${drawn} reveals (${types.join(", ")} at 375x667 and 390x844, at a stored 176 and 200), the answer board the same size with and without Reduce Motion and stable on a refit`);
