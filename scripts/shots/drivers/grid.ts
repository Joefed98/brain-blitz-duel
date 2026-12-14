/**
 * Screenshot drivers for the grid puzzles: Fences, Fillomino, Bridges and Kakuro (1 Nov 2026), and Shikaku and
 * Lamplighter (stage 12, 4 Dec 2026: their Logic 2 boards are size × height, a row taller than wide, so the old
 * square-grid taps of logic.ts landed in the wrong rows). Each seeds half the solution for the mid-play frame and all
 * but one item for the solve, then plays the last item through the real UI.
 */
import type { Page } from "playwright";

import { bridgePairs } from "../../../src/lib/duel/bridges";
import { edgeDots, fencesEdgeCount, FENCES_LINE } from "../../../src/lib/duel/fences";
import { lightUpHeightOf } from "../../../src/lib/duel/lightUp";
import { STAGE, type Driver, type FullPuzzle } from "../driver";

const half = <T,>(items: readonly T[]) => items.slice(0, Math.max(1, Math.floor(items.length / 2)));

async function svgPoint(page: Page, selector: string, vb: number, x: number, y: number) {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  const s = Math.min(box.width, box.height) / vb;
  return { x: box.x + (box.width - vb * s) / 2 + x * s, y: box.y + (box.height - vb * s) / 2 + y * s };
}

/* Fences: 100 SVG units a cell, 22 round the dots (fences.tsx). */
const FU = 100;
const FPAD = 22;
const fencesStates = (p: FullPuzzle, edges: readonly number[]) => {
  const on = new Set(edges);
  return Array.from({ length: fencesEdgeCount(p.size) }, (_, e) => (on.has(e) ? FENCES_LINE : 0));
};
const fences: Driver = {
  board: "[data-logic-stage='fences'] svg",
  seedMid: (p) => ({ fencesEdges: fencesStates(p, half(p.solution as number[])) }),
  seedNearSolved: (p) => ({ fencesEdges: fencesStates(p, (p.solution as number[]).slice(0, -1)) }),
  solve: async ({ page, puzzle }) => {
    const size = puzzle.size as number;
    const [a, b] = edgeDots(size, (puzzle.solution as number[]).at(-1)!);
    // The live board's squares may stand taller than wide and its margin is slimmer (the Logic redesign, 14 Dec 2026):
    // read both from the board's own viewBox.
    const sel = "[data-logic-stage='fences'] svg";
    const vb = await page.locator(sel).first().evaluate((el) => (el.getAttribute("viewBox") ?? "").split(/\s+/).map(Number));
    const vbW = vb[2] || size * FU + 2 * FPAD;
    const vbH = vb[3] || vbW;
    const pad = (vbW - size * FU) / 2;
    const uh = (vbH - 2 * pad) / size;
    const xy = (d: number) => [pad + (d % (size + 1)) * FU, pad + Math.floor(d / (size + 1)) * uh];
    const [ax, ay] = xy(a);
    const [bx, by] = xy(b);
    const box = await page.locator(sel).first().boundingBox();
    if (!box) throw new Error(`no box for ${sel}`);
    await page.mouse.click(box.x + (((ax! + bx!) / 2) / vbW) * box.width, box.y + (((ay! + by!) / 2) / vbH) * box.height);
  },
  solveShotsMs: [120, 450, 850],
};

/* Fillomino: blanks numbered from the solution; the last blank by its number on the pad, then a tap. */
const blanks = (p: FullPuzzle) => (p.givens as number[]).flatMap((g, i) => (g ? [] : [i]));
const fillValues = (p: FullPuzzle, cells: readonly number[]) => {
  const on = new Set(cells);
  return (p.solution as number[]).map((v, i) => (on.has(i) ? v : 0));
};
const fillomino: Driver = {
  board: "[data-logic-stage='fillomino'] [data-cell]",
  seedMid: (p) => ({ fillominoValues: fillValues(p, half(blanks(p))) }),
  seedNearSolved: (p) => ({ fillominoValues: fillValues(p, blanks(p).slice(0, -1)) }),
  solve: async ({ page, puzzle, wait }) => {
    // Number first (3 Nov 2026): pick the number on the pad, then tap the square.
    const last = blanks(puzzle).at(-1)!;
    await page.locator(`[data-logic-stage='fillomino'] [data-fillomino-tool="${(puzzle.solution as number[])[last]}"]`).first().click();
    await wait(120);
    await page.locator(`[data-logic-stage='fillomino'] [data-cell="${last}"]`).first().click();
  },
  solveShotsMs: [120, 450, 850],
};

/* Bridges: 100 SVG units a cell (bridges.tsx); the last pair by a drag island to island. */
const built = (p: FullPuzzle, upto: number) => (p.solution as number[]).map((k, i) => (i < upto ? k : 0));
const lastPair = (p: FullPuzzle) => (p.solution as number[]).reduce((last, k, i) => (k ? i : last), -1);
const bridges: Driver = {
  board: "[data-logic-stage='bridges'] svg",
  seedMid: (p) => ({ bridgesCounts: built(p, Math.floor((p.solution as number[]).length / 2)) }),
  seedNearSolved: (p) => {
    const counts = built(p, (p.solution as number[]).length);
    counts[lastPair(p)] = 0;
    return { bridgesCounts: counts };
  },
  solve: async ({ page, puzzle, wait }) => {
    const size = puzzle.size as number;
    const pair = bridgePairs(puzzle.islands, size)[lastPair(puzzle)]!;
    const times = (puzzle.solution as number[])[lastPair(puzzle)]!;
    const centre = (cell: number) => svgPoint(page, "[data-logic-stage='bridges'] svg", size * 100, (cell % size) * 100 + 50, Math.floor(cell / size) * 100 + 50);
    const a = await centre(puzzle.islands[pair.a].cell);
    const b = await centre(puzzle.islands[pair.b].cell);
    for (let i = 0; i < times; i++) {
      await page.mouse.move(a.x, a.y);
      await page.mouse.down();
      await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 4 });
      await page.mouse.move(b.x, b.y, { steps: 4 });
      await page.mouse.up();
      await wait(200);
    }
  },
  solveShotsMs: [120, 450, 850],
};

/* Kakuro: white squares from the solution; the last by tap and pad. */
const kakuroValues = (p: FullPuzzle, cells: readonly number[]) => {
  const on = new Set(cells);
  return (p.solution as number[]).map((v, i) => (on.has(i) ? v : 0));
};
const kakuro: Driver = {
  board: "[data-logic-stage='kakuro'] [data-kakuro-cell]",
  seedMid: (p) => ({ kakuroValues: kakuroValues(p, half(p.white as number[])) }),
  seedNearSolved: (p) => ({ kakuroValues: kakuroValues(p, (p.white as number[]).slice(0, -1)) }),
  solve: async ({ page, puzzle, wait }) => {
    const last = (puzzle.white as number[]).at(-1)!;
    await page.locator(`[data-kakuro-cell="${last}"]`).first().click();
    await wait(120);
    await page.locator("[data-game-controls] button", { hasText: new RegExp(`^${(puzzle.solution as number[])[last]}$`) }).first().click();
  },
  solveShotsMs: [120, 450, 850],
};

/** Centre of a board's nth square (both boards draw one child per square, in order, before anything else). */
async function squareCentre(page: Page, board: string, cell: number) {
  const box = await page.locator(`${STAGE} ${board} > :nth-child(${cell + 1})`).first().boundingBox();
  if (!box) throw new Error(`no square ${cell} in ${board}`);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/* Shikaku: rectangles from the solution; the last one drawn by a drag corner to corner. */
type Rect = { r0: number; c0: number; r1: number; c1: number };
const SHIKAKU_BOARD = "[data-logic2='shikaku']";
const shikaku: Driver = {
  board: SHIKAKU_BOARD,
  seedMid: (p) => ({ shikakuRects: half(p.solution as Rect[]) }),
  seedNearSolved: (p) => ({ shikakuRects: (p.solution as Rect[]).slice(0, -1) }),
  solve: async ({ page, puzzle }) => {
    const size = puzzle.size as number;
    const r = (puzzle.solution as Rect[]).at(-1)!;
    const a = await squareCentre(page, SHIKAKU_BOARD, r.r0 * size + r.c0);
    const b = await squareCentre(page, SHIKAKU_BOARD, r.r1 * size + r.c1);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 3 });
    await page.mouse.move(b.x, b.y, { steps: 3 });
    await page.mouse.up();
  },
  solveShotsMs: [120, 450, 850],
};

/* Lamplighter: lamps (mark 1) on the solution's squares; the last lamp by a tap. */
const LIGHTUP_BOARD = "[data-logic2='lightup']";
const lampMarks = (p: FullPuzzle, lamps: readonly number[]) => {
  const on = new Set(lamps);
  return Array.from({ length: (p.size as number) * lightUpHeightOf(p) }, (_, cell) => (on.has(cell) ? 1 : 0));
};
const lightup: Driver = {
  board: LIGHTUP_BOARD,
  seedMid: (p) => ({ lightUpMarks: lampMarks(p, half(p.solution as number[])) }),
  seedNearSolved: (p) => ({ lightUpMarks: lampMarks(p, (p.solution as number[]).slice(0, -1)) }),
  solve: async ({ page, puzzle }) => {
    const at = await squareCentre(page, LIGHTUP_BOARD, (puzzle.solution as number[]).at(-1)!);
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.mouse.up();
  },
  solveShotsMs: [120, 450, 850],
};

export const GRID_DRIVERS: Record<string, Driver> = { fences, fillomino, bridges, kakuro, shikaku, lightup };
