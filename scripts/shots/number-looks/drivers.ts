/**
 * What scripts/shots/number-looks-shots.ts plays on each game's live stage before a frame, through the same controls a
 * player uses, and the sample figures a box is photographed with (each possible under its game's rules page). A tool, not a check.
 */
import type { Page } from "playwright";

import { balanceSharedSolution, type BalanceSharedPuzzle } from "../../../src/lib/duel/balanceShared";
import type { PuzzleData } from "../../../src/lib/duel/types";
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

export const LOOK_DRIVERS: Record<string, LookDriver> = { balance };

export const BOX_SAMPLES: Record<string, Record<"win" | "loss", BoxSample>> = {
  balance: {
    win: { score: 193, parts: [["Completion", 150, 150], ["Speed", 23, 30], ["Par hangs", 20, 20]], line: "Solved in 53.2 s" },
    loss: { score: 94, parts: [["Level scales", 90, 120], ["Early", 4, 10]], line: "3 of 4 scales" },
  },
};

/** An answer for the reveal: the solution, or part of it. */
export const REVEAL_ANSWERS: Record<string, (puzzle: PuzzleData, win: boolean) => string> = {
  balance: (puzzle, win) => balanceSharedSolution(puzzle as BalanceSharedPuzzle).slice(0, win ? undefined : 3).join(","),
};
