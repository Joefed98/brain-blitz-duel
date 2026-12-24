/**
 * What scripts/shots/number-looks-shots.ts plays on each game's live stage before a frame, through the same controls a
 * player uses, and the sample figures a box is photographed with (each possible under its game's rules page). A tool, not a check.
 */
import type { Page } from "playwright";

import { balanceSharedSolution, type BalanceSharedPuzzle } from "../../../src/lib/duel/balanceShared";
import { decodeCheckoutDarts, type CheckoutDart } from "../../../src/lib/duel/checkout";
import { encodeKakuro } from "../../../src/lib/duel/kakuro";
import type { CheckoutPuzzleData, KakuroPuzzleData, PuzzleData } from "../../../src/lib/duel/types";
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

export const LOOK_DRIVERS: Record<string, LookDriver> = { balance, checkout, kakuro };

export const BOX_SAMPLES: Record<string, Record<"win" | "loss", BoxSample>> = {
  balance: {
    win: { score: 193, parts: [["Completion", 150, 150], ["Speed", 23, 30], ["Par hangs", 20, 20]], line: "Solved in 53.2 s" },
    loss: { score: 94, parts: [["Level scales", 90, 120], ["Early", 4, 10]], line: "3 of 4 scales" },
  },
  kakuro: {
    win: { score: 197, parts: [["Completion", 150, 150], ["Speed", 27, 30], ["Accuracy", 20, 20]], line: "Solved in 74.2 s" },
    loss: { score: 101, parts: [["Squares right", 97, 120], ["Early", 4, 8]], line: "15 of 19 squares" },
  },
  checkout: {
    win: { score: 194, parts: [["Completion", 150, 150], ["Speed", 24, 30], ["Fewest darts", 15, 15], ["No busts", 5, 5]], line: "Solved in 47.8 s" },
    loss: { score: 100, parts: [["Targets", 96, 120], ["Early", 4, 8]], line: "4 of 5 targets" },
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
  checkout: (puzzle, win) => {
    const p = puzzle as CheckoutPuzzleData;
    const all = (p.routes ?? []).flatMap((r, i) => decodeCheckoutDarts(r, p.stages[i]!.maxDarts).map((d) => `${d.wedge}:${d.ring}`));
    return all.slice(0, win ? undefined : -1).join(",");
  },
};
