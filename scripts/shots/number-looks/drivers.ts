/**
 * What scripts/shots/number-looks-shots.ts plays on each game's live stage before a frame, through the same controls a
 * player uses, and the sample figures a box is photographed with (each possible under its game's rules page). A tool, not a check.
 */
import type { Page } from "playwright";

import { balanceSharedSolution, type BalanceSharedPuzzle } from "../../../src/lib/duel/balanceShared";
import { decodeCheckoutDarts, type CheckoutDart } from "../../../src/lib/duel/checkout";
import { encodeKakuro } from "../../../src/lib/duel/kakuro";
import { npPairBoard, pyramidPairsSolution, type PyramidPairsPuzzle } from "../../../src/lib/duel/pyramidPairs";
import { encodeNumline, NUMLINE_SCALE, numlineShare } from "../../../src/lib/duel/numline";
import { ballparkItemValue } from "../../../src/lib/duel/numberRedesign";
import type { CheckoutPuzzleData, KakuroPuzzleData, NumlinePuzzleData, PuzzleData, TargetNumberPuzzleData } from "../../../src/lib/duel/types";
import { encodeSteps } from "../../../src/lib/duel/target";
import { joinTargetRounds, targetRoundPuzzle, targetRoundsOf } from "../../../src/lib/duel/targetRounds";
import { dartSpot } from "../../../src/puzzles/checkout";
import type { BoxSample } from "./preview";

export type LookKind = "mid" | "win" | "loss";
export type LookDriver = (page: Page, puzzle: PuzzleData, kind: LookKind) => Promise<void>;

const STAGE = "[data-game-stage]";

/** Counterweight: the solution's own hangs, two short of it mid-play, the last one left off for a loss. */
const balance: LookDriver = async (page, puzzle, kind) => {
  const p = puzzle as BalanceSharedPuzzle;
  const log = balanceSharedSolution(p);
  const first = p.groups[0]!.tray.length - (p.groups[0]!.spare ? 1 : 0);
  // The win keeps the last hang back too: a solved round leaves the play screen in this harness (`settled` draws it).
  const n = kind === "mid" ? Math.max(1, Math.ceil(first / 2)) : kind === "win" ? log.length : log.length - 1;
  for (const [i, event] of log.slice(0, n).entries()) {
    const [w, b, peg] = event.split(":").map(Number);
    await page.locator(`${STAGE} [data-tray-cup="${w}"]`).click({ force: true });
    await page.waitForTimeout(80);
    await page.locator(`${STAGE} [data-shared-scale="${b}"] .balance-notch`).nth(peg!).click({ force: true });
    await page.waitForTimeout(i === first - 1 ? 1300 : 120);
  }
  // A weight picked up mid-play, as in the picture.
  if (kind === "mid") await page.locator(`${STAGE} [data-tray-cup]`).first().click({ force: true });
};

/** Checkout: the fewest-darts routes, thrown on the board; mid-play stops one dart into a target of two or more. */
const checkout: LookDriver = async (page, puzzle, kind) => {
  const p = puzzle as CheckoutPuzzleData;
  const routes = (p.routes ?? []).map((r, i) => decodeCheckoutDarts(r, p.stages[i]!.maxDarts));
  const throwAt = async (dart: CheckoutDart, wait: number) => {
    const spot = dartSpot(dart, false, 1);
    const box = (await page.locator(`${STAGE} [data-checkout-tap]`).boundingBox())!;
    await page.mouse.click(box.x + (spot.x / 200) * box.width, box.y + (spot.y / 200) * box.height);
    await page.waitForTimeout(wait);
  };
  const stop = kind === "mid" ? Math.max(1, routes.findIndex((r, i) => i > 0 && r.length > 1)) : routes.length - 1;
  for (const [t, darts] of routes.entries()) {
    if (t > stop) break;
    const list = t < stop || kind === "win" ? darts : darts.slice(0, kind === "mid" ? 1 : darts.length - 1);
    for (const [i, dart] of list.entries()) await throwAt(dart, i === list.length - 1 && t < stop ? 1250 : 560);
  }
};

/** Kakuro: the solution's digits in reading order, on the keys; mid-play leaves about half, a loss the last four. */
const kakuro: LookDriver = async (page, puzzle, kind) => {
  const p = puzzle as KakuroPuzzleData;
  const cells = p.white;
  const n = kind === "win" ? cells.length : kind === "loss" ? cells.length - 4 : Math.ceil(cells.length * 0.55);
  for (const cell of cells.slice(0, n)) {
    await page.locator(`${STAGE} [data-kakuro-cell="${cell}"]`).click({ force: true });
    const d = p.solution![cell]!;
    await page.locator(`${STAGE} .kakuro-key`).nth(d - 1).click({ force: true });
    await page.waitForTimeout(40);
  }
  await page.waitForTimeout(700);
};

/** Ballpark: each number a little off its true spot; mid-play stops on the third, a loss with the last one held. */
const numline: LookDriver = async (page, puzzle, kind) => {
  const p = puzzle as NumlinePuzzleData;
  const n = kind === "win" ? 15 : kind === "loss" ? 14 : 2;
  const board = (await page.locator(`${STAGE} [data-numline-board]`).boundingBox())!;
  const ends = await page.locator(`${STAGE} [data-ruler]`).evaluate((svg) => {
    const box = svg.getBoundingClientRect();
    const short = box.height < 700;
    return { one: box.top + (short ? 88 + 45.5 : 91 + 48), zero: box.bottom - (short ? 71 + 45.5 : 67 + 48) };
  });
  const tap = async (i: number) => {
    const line = p.stages[Math.floor(i / 5)]!;
    const share = Math.max(0.01, Math.min(0.99, numlineShare(line, ballparkItemValue(line.items[i % 5]!)!) + [0.01, -0.009, 0.004, 0, 0.01][i % 5]!));
    await page.mouse.click(board.x + board.width / 2, ends.zero - share * (ends.zero - ends.one));
  };
  for (let i = 0; i < n; i++) {
    await tap(i);
    await page.waitForTimeout(40);
    await page.locator(`${STAGE} .nbp-place`).click();
    await page.waitForTimeout(i % 5 === 4 && i < 14 ? 1700 : 40);
  }
  if (kind !== "win") await tap(n);
  await page.waitForTimeout(400);
};

/** Integer Pyramid: stones by tap, as its solution has them; a loss leaves the last pair's top bricks open. */
const numpyramid: LookDriver = async (page, puzzle, kind) => {
  const p = puzzle as PyramidPairsPuzzle;
  const put = async (events: readonly string[], pair: number) => {
    const board = npPairBoard(p, pair);
    for (const event of events) {
      if (event === "c") {
        await page.locator(`${STAGE} .nps-check`).click();
        continue;
      }
      const [stone, slot] = event.split(":");
      const cell = board.givens[0].findIndex((_, c) => board.slot(0, c) === Number(slot));
      const at = cell >= 0 ? `0:${cell}` : `1:${board.givens[1].findIndex((_, c) => board.slot(1, c) === Number(slot))}`;
      await page.locator(`${STAGE} [data-np-stone="${stone}"]`).click();
      await page.locator(`${STAGE} [data-np-pair-cell="${at}"]`).click();
    }
  };
  if (kind === "mid") {
    const board = npPairBoard(p, 0);
    const linked = board.slot(0, board.links[0]!.a);
    const first = [linked, ...board.empty.filter((s) => s !== linked)];
    await put(pyramidPairsSolution(p, 0, first).slice(0, 2), 0);
  } else {
    // depthRev 5 (#989, 26 Dec 2026) deals one linked pair; depthRev 4 dealt two.
    const last = p.pairs.length - 1;
    for (let pair = 0; pair < last; pair++) {
      await put(pyramidPairsSolution(p, pair), pair);
      await page.waitForTimeout(1200);
    }
    const all = pyramidPairsSolution(p, last, [...npPairBoard(p, last).empty].reverse());
    await put(kind === "win" ? all : all.slice(0, -4), last);
  }
  await page.waitForTimeout(kind === "win" ? 0 : 400);
};

/** Exact: each stored shortest route by its own taps; mid-play waits on a sign after two steps, a loss before the last. */
const target: LookDriver = async (page, puzzle, kind) => {
  const p = puzzle as TargetNumberPuzzleData;
  const rounds = targetRoundsOf(p);
  const last = kind === "mid" ? 0 : rounds.length - 1;
  const sign = async (op: string) => page.locator(`${STAGE} .nex-sign`).nth(["+", "-", "×", "÷"].indexOf(op)).click({ force: true });
  for (let k = 0; k <= last; k++) {
    const route = targetRoundPuzzle(p, k).solution ?? [];
    const pool = rounds[k]!.tiles.map((value, id) => ({ id, value, on: true }));
    const n = kind === "mid" ? Math.min(2, route.length - 1) : k === last && kind === "loss" ? route.length - 1 : route.length;
    let held = -1;
    const tap = async (id: number) => page.locator(`${STAGE} [data-tile-id="${id}"]`).click({ force: true });
    for (const step of route.slice(0, n)) {
      const a = pool.find((t) => t.on && t.value === step.a && t.id === held) ?? pool.find((t) => t.on && t.value === step.a)!;
      const b = pool.find((t) => t.on && t.value === step.b && t !== a)!;
      if (a.id !== held) await tap(a.id);
      await sign(step.operator);
      await tap(b.id);
      a.value = step.result;
      b.on = false;
      held = a.id;
      await page.waitForTimeout(60);
    }
    if (kind === "mid") {
      if (n === 0) await tap(pool.find((t) => t.value === route[0]!.a)!.id);
      await sign(route[n]!.operator);
    }
    await page.waitForTimeout(k < last ? 1400 : 300);
  }
};

export const LOOK_DRIVERS: Record<string, LookDriver> = { target, balance, checkout, kakuro, numline, numpyramid };

export const BOX_SAMPLES: Record<string, Record<"win" | "loss", BoxSample>> = {
  balance: {
    win: { score: 193, parts: [["Finish", 150, 150], ["Par", 20, 20], ["Speed", 23, 30]], line: "Both beams level in 5 hangs" },
    loss: { score: 94, parts: [["Progress", 94, 130], ["Time", 90, null]], line: "Beam B still tips" },
  },
  kakuro: {
    win: { score: 197, parts: [["Finish", 150, 150], ["Clean", 20, 20], ["Speed", 27, 30]], line: "All runs complete" },
    loss: { score: 101, parts: [["Progress", 101, 130], ["Time", 120, null]], line: "15 of 19 squares" },
  },
  target: {
    win: { score: 195, parts: [["Finish", 150, 150], ["Par", 20, 20], ["Speed", 25, 30]], line: "175 in 2 steps" },
    loss: { score: 96, parts: [["Progress", 96, 130], ["Time", 75, null]], line: "150 was 25 short" },
  },
  numpyramid: {
    win: { score: 195, parts: [["Finish", 150, 150], ["Clean", 20, 20], ["Speed", 25, 30]], line: "Solved in 81.3 s" },
    loss: { score: 119, parts: [["Progress", 119, 130], ["Time", 120, null]], line: "1 of 2 pairs" },
  },
  numline: {
    win: { score: 200, parts: [["Finish", 150, 150], ["Consistency", 20, 20], ["Speed", 30, 30]], line: "All 15 inside the band" },
    loss: { score: 102, parts: [["Progress", 102, 130], ["Time", 90, null]], line: "Placed 14 of 15 numbers" },
  },
  checkout: {
    win: { score: 194, parts: [["Finish", 150, 150], ["Bonus", 20, 20], ["Speed", 24, 30]], line: "5 targets in 7 darts" },
    loss: { score: 100, parts: [["Progress", 100, 130], ["Time", 90, null]], line: "4 of 5 checkouts" },
  },
};

/** An answer for the reveal: the solution, or part of it. */
export const REVEAL_ANSWERS: Record<string, (puzzle: PuzzleData, win: boolean) => string> = {
  balance: (puzzle, win) => balanceSharedSolution(puzzle as BalanceSharedPuzzle).slice(0, win ? undefined : 3).join(","),
  kakuro: (puzzle, win) => {
    const p = puzzle as KakuroPuzzleData;
    const all = p.solution!.map((v, c) => (win || p.white.indexOf(c) < p.white.length - 4 ? v : 0));
    if (!win) all[p.white[2]!] = (all[p.white[2]!]! % 9) + 1;
    return encodeKakuro(all);
  },
  target: (puzzle, win) => {
    const p = puzzle as TargetNumberPuzzleData;
    const rounds = targetRoundsOf(p);
    return joinTargetRounds(rounds.map((_, i) => encodeSteps((targetRoundPuzzle(p, i).solution ?? []).slice(0, win || i < rounds.length - 1 ? undefined : -1))));
  },
  numpyramid: (puzzle, win) => {
    const p = puzzle as PyramidPairsPuzzle;
    const all = p.pairs.map((_, pair) => pyramidPairsSolution(p, pair));
    return all.flatMap((events, pair) => (win || pair < all.length - 1 ? events : events.slice(0, -4))).join(",");
  },
  numline: (puzzle, win) => {
    const p = puzzle as NumlinePuzzleData;
    const all = p.stages.flatMap((line) => line.items.map((item, i) => Math.round(NUMLINE_SCALE * Math.max(0, Math.min(1, numlineShare(line, ballparkItemValue(item)!) + [0.01, -0.009, 0.05, 0, 0.01][i]!)))));
    return encodeNumline(all.slice(0, win ? undefined : 14));
  },
  checkout: (puzzle, win) => {
    const p = puzzle as CheckoutPuzzleData;
    const all = (p.routes ?? []).flatMap((r, i) => decodeCheckoutDarts(r, p.stages[i]!.maxDarts).map((d) => `${d.wedge}:${d.ring}`));
    return all.slice(0, win ? undefined : -1).join(",");
  },
};
