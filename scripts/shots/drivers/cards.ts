import type { Page } from "playwright";
import { readFileSync } from "node:fs";

import { fcApply, freecellGameAt, FC_COLS, FC_PILE_HOME } from "../../../src/lib/arcade/cards/freecell";
import { fcCardBox } from "../../../src/lib/arcade/cards/freecell.renderer";
import { fcSignedLayout } from "../../../src/lib/arcade/cards/freecellSigned.renderer";
import { signedView } from "../../../src/lib/arcade/cards/signedDeck.renderer";
import { fhBestColumnOf, fhDraftApply, fhDraftInit, fhDraftLevelOf, fhPair, fhSquareGain } from "../../../src/lib/arcade/cards/fiveHandsDraft";
import { fiveHandsTable } from "../../../src/lib/arcade/cards/fiveHandsSigned.renderer";
import { summitApply, summitDeal, summitInit, summitLevelOf, TP_REV_DEALT, TP_INPUT_PARK, TP_PARK_PILE, TP_STOCK_PILE } from "../../../src/lib/arcade/cards/tripeaks";
import { summitCardBox, summitParkBox, summitTable } from "../../../src/lib/arcade/cards/tripeaksSigned.renderer";
import { rummyApplyDiscard, rummyApplyDraw, rummyGameAt, RUMMY_FROM_DISCARD, RUMMY_REV_PAR } from "../../../src/lib/arcade/cards/rummy";
import { rummySignedLayout } from "../../../src/lib/arcade/cards/rummySigned.renderer";
import { rummySolutionsV2 } from "../../rummy-kits";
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

/** Free Cell's proved lines on each level's deals (freecellRev 8), a move as pile, card and destination. */
export function freecellMoves(puzzle: { seed: number; level?: string | null }): [number, number, number][] {
  const read = (name: string) => JSON.parse(readFileSync(new URL(`../../fixtures/${name}.json`, import.meta.url), "utf8")) as unknown;
  const level = puzzle.level ?? "normal";
  const lines =
    level === "normal"
      ? (read("freecell-solutions-v4") as string[])
      : (read(level === "easy" ? "freecell-solutions-levels" : "freecell-solutions-levels-v6") as Record<string, string[]>)[level]!;
  return lines[puzzle.seed % lines.length]!.split(",").filter(Boolean).map((m) => m.split(":").map(Number) as [number, number, number]);
}

/** Free Cell: the first `moves` of the deal's par line, each card dragged pile to pile. */
async function freecellLine({ page, puzzle, wait }: DriverCtx, moves: number, gapMs: number): Promise<void> {
  const deal = puzzle as unknown as { seed: number; level?: string | null; freecellRev: number };
  const box = await page.locator("[data-play-area]").first().boundingBox();
  if (!box) throw new Error("no play area");
  const { h, u, k } = signedView(box);
  let state = freecellGameAt(deal.freecellRev, deal.level).init(deal.seed);
  for (const move of freecellMoves(deal).slice(0, moves)) {
    const [from, index, to] = move;
    const layout = fcSignedLayout(state, h, u);
    const a = fcCardBox(state, from, index, layout);
    const dest = state.cols[to];
    const b = to === FC_PILE_HOME ? { x: layout.row.homeX(1), y: 21 } : to < FC_COLS ? fcCardBox(state, to, Math.max(0, dest!.length - 1), layout) : { x: layout.row.cellX(to - FC_COLS), y: 21 };
    const at = (x: number, y: number) => ({ x: box.x + x * k, y: box.y + y * k });
    const start = at(a.x + 16, a.y + 12);
    const end = at(b.x + 16, b.y + 14);
    await drag(page, [start, { x: (start.x + end.x) / 2 + 12, y: (start.y + end.y) / 2 }, end, end], 22);
    const next = fcApply(state, from, index, to);
    if (!next) throw new Error(`move ${move.join(":")} refused`);
    state = next;
    await wait(gapMs);
  }
}
const freecell: Driver = {
  board: "[data-play-area]",
  partial: (ctx) => freecellLine(ctx, 9, 300),
  solveFromStart: true,
  solve: (ctx) => freecellLine(ctx, Infinity, 420),
  solveShotsMs: [500, 1100, 1700, 2500, 3300],
};

/** Summit (tripeaksRev 8, the signed table): the deal's own clearing line, tapped card by card (the park slot, then its card). */
async function summitLine({ page, puzzle, wait }: DriverCtx, part: number, gapMs: number): Promise<void> {
  const level = summitLevelOf(puzzle.level);
  const lines = JSON.parse(readFileSync(new URL("../../fixtures/summit-park-deals.json", import.meta.url), "utf8")) as Record<string, { line: string }[]>;
  const deal = summitDeal(level, puzzle.seed);
  const line = lines[level]![deal.index]!.line.split(",").map(Number);
  let state = summitInit(level, deal.dealSeed, deal.par, deal.index, TP_REV_DEALT);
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

/** Five Hands (fiveHandsRev 5, the signed table): the deck's own proved line (a greedy one on any other deck), each card dragged to its square, then the best column named on its star. */
async function draftLine({ page, puzzle, wait }: DriverCtx, turns: number, name: boolean, hold: boolean): Promise<void> {
  const decks = JSON.parse(readFileSync(new URL("../../fixtures/fivehands-draft-decks.json", import.meta.url), "utf8")) as Record<string, { seed: number; line: [number, number][] }[]>;
  const line = Object.values(decks).flat().find((d) => d.seed === puzzle.seed)?.line;
  let state = fhDraftInit(puzzle.seed, fhDraftLevelOf(puzzle.level));
  const box = await page.locator("[data-play-area]").first().boundingBox();
  if (!box) throw new Error("no play area");
  const { h, k, u } = signedView(box);
  const t = fiveHandsTable(h, u);
  const mid = (b: { x: number; y: number; w: number; h: number }) => ({ x: box.x + (b.x + b.w / 2) * k, y: box.y + (b.y + b.h / 2) * k });
  const choose = (n: number): [number, number] => {
    if (line) return line[n]!;
    let best: { at: [number, number]; gain: number } = { at: [0, 0], gain: -Infinity };
    fhPair(state.deck, n)!.forEach((card, c) => state.grid!.forEach((x, sq) => {
      const gain = x >= 0 ? -Infinity : fhSquareGain(state.grid!, card, sq);
      if (gain > best.gain) best = { at: [c, sq], gain };
    }));
    return best.at;
  };
  for (let n = 0; n < turns; n++) {
    const [card, sq] = choose(n);
    const from = mid(t.pair[card]!);
    const to = mid(t.square(sq));
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 });
    await page.mouse.move(to.x, to.y, { steps: 5 });
    await wait(90);
    if (hold && n === turns - 1) return;
    await page.mouse.up();
    state = fhDraftApply(state, card, sq) ?? state;
    await wait(330);
  }
  if (!name) return;
  const star = mid(t.square(fhBestColumnOf(state).column));
  await page.mouse.click(star.x, box.y + (t.tabs + 9) * k);
}
const fivehands: Driver = {
  board: "[data-play-area]",
  // Twelve cards down and the thirteenth held over its square, its two lines lit.
  partial: (ctx) => draftLine(ctx, 13, false, true),
  solveFromStart: true,
  solve: (ctx) => draftLine(ctx, 20, true, false),
  solveShotsMs: [400, 1000, 1600, 2300, 3200],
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

/** Rummy Rush: `turns` of the deal's own proof line, a tap on a pile then on the card thrown; `drawn` stops with the last draw in hand. */
/** The deal's proof line: `turns` of it, always short of the turn that ends the run, or all of it (null). */
async function rummyLine({ page, puzzle, wait }: DriverCtx, turns: number | null): Promise<void> {
  const p = puzzle as { seed: number; level?: string };
  const level = p.level ?? "normal";
  let state = rummyGameAt(level, RUMMY_REV_PAR).init(p.seed);
  const line = rummySolutionsV2(level)[state.deal]!.line;
  const box = await page.locator("[data-play-area]").first().boundingBox();
  if (!box) throw new Error("no play area");
  const { h, k } = signedView(box);
  const tap = (b: { x: number; y: number; w: number; h: number }) => page.mouse.click(box.x + (b.x + 30) * k, box.y + (b.y + b.h / 2) * k);
  for (let n = 0; n < (turns === null ? line.length : Math.min(turns, line.length - 1)); n++) {
    const [from, thrown] = line[n]!;
    const t = rummySignedLayout(state, h);
    await tap(from === RUMMY_FROM_DISCARD ? t.pile : t.stock);
    state = rummyApplyDraw(state, from) ?? state;
    await wait(420);
    await tap(rummySignedLayout(state, h).spots.find((s) => s.card === thrown)!);
    state = rummyApplyDiscard(state, thrown) ?? state;
    await wait(420);
  }
}
const rummy: Driver = {
  board: "[data-play-area]",
  partial: (ctx) => rummyLine(ctx, 3),
  solveFromStart: true,
  solve: (ctx) => rummyLine(ctx, null),
  solveShotsMs: [400, 900, 1400, 2000, 2900],
};

export const CARD_DRIVERS: Record<string, Driver> = { freecell, tripeaks, pokersquares, fivehands, pyramid, golfsol, muggins, rummy };
