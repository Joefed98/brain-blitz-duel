import type { Page } from "playwright";
import { readFileSync } from "node:fs";

import { fcApply, freecellGameAt, FC_COLS, FC_PILE_HOME } from "../../../src/lib/arcade/cards/freecell";
import { fcCardBox } from "../../../src/lib/arcade/cards/freecell.renderer";
import { fcSignedLayout } from "../../../src/lib/arcade/cards/freecellSigned.renderer";
import { signedView } from "../../../src/lib/arcade/cards/signedDeck.renderer";
import { summitApply, summitDeal, summitInit, summitLevelOf, TP_INPUT_PARK, TP_PARK_PILE, TP_STOCK_PILE } from "../../../src/lib/arcade/cards/tripeaks";
import { summitCardBox, summitParkBox, summitTable } from "../../../src/lib/arcade/cards/tripeaksSigned.renderer";
import { summitLineAct } from "../../cards/summitParkBots";
import { drag, type Driver, type DriverCtx } from "../driver";

/**
 * Cards & Board (Free Cell, Summit, Full House, Five Hands, Pyramid, Golf Solitaire, Muggins): a few real taps on the board for the mid-play frame. The board
 * ([data-play-area]) is the 414 × 772 world at a uniform scale, so world points map straight onto its box.
 */
const W = 414;
const H = 772;

async function tapWorld(page: Page, x: number, y: number) {
  const box = await page.locator("[data-play-area]").first().boundingBox();
  if (!box) throw new Error("no play area");
  await page.mouse.click(box.x + (x / W) * box.width, box.y + (y / H) * box.height);
}

async function taps({ page, wait }: DriverCtx, points: readonly (readonly [number, number])[], gapMs = 450) {
  for (const [x, y] of points) {
    await tapWorld(page, x, y);
    await wait(gapMs);
  }
}

/** Taps on a signed table (signedDeck.renderer.ts): 390 units wide, as tall as its canvas, units from the top left. */
async function signedTaps({ page, wait }: DriverCtx, points: readonly (readonly [number, number])[], gapMs = 450) {
  for (const [x, y] of points) {
    const box = await page.locator("[data-play-area]").first().boundingBox();
    if (!box) throw new Error("no play area");
    await page.mouse.click(box.x + (x * box.width) / 390, box.y + (y * box.width) / 390);
    await wait(gapMs);
  }
}

/** FreeCell: the top cards of each column in turn (each tap sends a card to its best spot). */
const freecell: Driver = {
  board: "[data-play-area]",
  // Columns 62 wide on a 46 pitch from x 3, y 110, 78.6 a card: a five-card column's top card at 424.
  partial: (ctx) => signedTaps(ctx, [2, 4, 6, 7, 1, 5].map((c) => [3 + c * 46 + 20, 460] as const)),
  // The deal's par line (the stored Normal solutions), every move dragged pile to pile.
  solveFromStart: true,
  solve: async ({ page, puzzle, wait }) => {
    const lines = JSON.parse(readFileSync(new URL("../../fixtures/freecell-solutions-v4.json", import.meta.url), "utf8")) as string[];
    const box = await page.locator("[data-play-area]").first().boundingBox();
    if (!box) throw new Error("no play area");
    const { h, u, k } = signedView(box);
    let state = freecellGameAt(puzzle.freecellRev, null).init(puzzle.seed);
    for (const move of lines[puzzle.seed]!.split(",").filter(Boolean)) {
      const [from, index, to] = move.split(":").map(Number) as [number, number, number];
      const layout = fcSignedLayout(state, h, u);
      const a = fcCardBox(state, from, index, layout);
      const dest = state.cols[to];
      const b = to === FC_PILE_HOME ? { x: layout.row.homeX(1), y: 21 } : to < FC_COLS ? fcCardBox(state, to, Math.max(0, dest!.length - 1), layout) : { x: layout.row.cellX(to - FC_COLS), y: 21 };
      const at = (x: number, y: number) => ({ x: box.x + x * k, y: box.y + y * k });
      const start = at(a.x + 16, a.y + 12);
      const end = at(b.x + 16, b.y + 14);
      await drag(page, [start, { x: (start.x + end.x) / 2 + 12, y: (start.y + end.y) / 2 }, end, end], 22);
      const next = fcApply(state, from, index, to);
      if (!next) throw new Error(`move ${move} refused`);
      state = next;
      await wait(420);
    }
  },
  solveShotsMs: [500, 1100, 1700, 2500, 3300],
};

/** Summit (tripeaksRev 8, the signed table): the deal's own clearing line, tapped card by card (the park slot, then its card). */
async function summitLine({ page, puzzle, wait }: DriverCtx, part: number, gapMs: number): Promise<void> {
  const level = summitLevelOf(puzzle.level);
  const lines = JSON.parse(readFileSync(new URL("../../fixtures/summit-park-deals.json", import.meta.url), "utf8")) as Record<string, { line: string }[]>;
  const deal = summitDeal(level, puzzle.seed);
  const line = lines[level]![deal.index]!.line.split(",").map(Number);
  let state = summitInit(level, deal.dealSeed, deal.par, deal.index);
  const box = await page.locator("[data-play-area]").first().boundingBox();
  if (!box) throw new Error("no play area");
  const { h, k } = signedView(box);
  const t = summitTable(h);
  const tap = async (b: { x: number; y: number; w: number; h: number }) => page.mouse.click(box.x + (b.x + 8) * k, box.y + (b.y + b.h - 10) * k);
  for (const a of line.slice(0, Math.ceil(line.length * part))) {
    const act = summitLineAct(a);
    if (act.k === TP_INPUT_PARK) {
      await tap(t.slot);
      await wait(220);
    }
    await tap(act.a === TP_STOCK_PILE ? t.stock : act.a === TP_PARK_PILE ? summitParkBox(state, t) : summitCardBox(act.a, t));
    state = summitApply(state, act.k, act.a) ?? state;
    await wait(gapMs);
  }
}
const tripeaks: Driver = {
  board: "[data-play-area]",
  partial: (ctx) => summitLine(ctx, 0.45, 350),
  solveFromStart: true,
  solve: (ctx) => summitLine(ctx, 1, 520),
  solveShotsMs: [400, 900, 1300, 2000, 2900],
};

/** Poker Squares: twelve cards placed across the top rows. */
const pokersquares: Driver = {
  board: "[data-play-area]",
  partial: (ctx) => taps(ctx, Array.from({ length: 12 }, (_, sq) => [8 + (sq % 5) * 68 + 31, 44 + Math.floor(sq / 5) * 92 + 43] as const), 400),
};

/** Five Hands: nine cards, each tapped onto the first open row (rows 86 apart from y 44; a tap mid-row). */
const fivehands: Driver = {
  board: "[data-play-area]",
  // All 20 cards, each round's five onto rows 0–4 in turn: on fiveHandsRev 3 the mid-play frame is the column pick.
  partial: (ctx) => taps(ctx, Array.from({ length: 20 }, (_, k) => [160, 44 + (k % 5) * 86 + 40] as const), 300),
  // A whole run (3 Nov 2026, for the reveal): the same 20 cards, then column 3 picked (slots 64 apart from x 8).
  solveFromStart: true,
  solve: (ctx) => taps(ctx, [...Array.from({ length: 20 }, (_, k) => [160, 44 + (k % 5) * 86 + 40] as const), [8 + 2 * 64 + 29, 44 + 2 * 86 + 40]], 300),
  solveShotsMs: [400, 1200],
};

/** Pyramid: across the bottom row (cards 54 × 78, 57 apart, centred, at y 346), then the stock (84 × 120 at 64, 520). */
const pyramid: Driver = {
  board: "[data-play-area]",
  partial: (ctx) => taps(ctx, [...Array.from({ length: 7 }, (_, j) => [207 - 199.5 + j * 57 + 27, 400] as const), [106, 580], ...Array.from({ length: 7 }, (_, j) => [207 - 199.5 + j * 57 + 27, 400] as const)], 380),
};

/** Golf Solitaire: each column's bottom card (55 × 80, 57 apart from x 8.5, the fifth at y 230), the stock, again. */
const golfsol: Driver = {
  board: "[data-play-area]",
  partial: (ctx) => taps(ctx, [...Array.from({ length: 7 }, (_, c) => [8.5 + c * 57 + 27, 290] as const), [102, 550], ...Array.from({ length: 7 }, (_, c) => [8.5 + c * 57 + 27, 290] as const)], 380),
};

/** Muggins: pick each hand tile in turn and press Play (on its better end); Draw when nothing fits. */
const muggins: Driver = {
  board: "[data-play-area]",
  partial: (ctx) => taps(ctx, [0, 1, 2, 3, 4, 5, 6].flatMap((k) => [[207 - 3.5 * 54 + k * 54 + 22, 535] as const, [326, 725] as const, [110, 725] as const]), 380),
};

export const CARD_DRIVERS: Record<string, Driver> = { freecell, tripeaks, pokersquares, fivehands, pyramid, golfsol, muggins };
