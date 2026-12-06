/**
 * Attention rework drivers (14 Oct 2026): Eagle Eye, Double Take and Tally. The mid-play
 * frame shows the new part of each game: Eagle Eye's two-target grid 3, Double Take's
 * rock pool (picture 2) and Tally's comparison tray.
 */
import type { Page } from "playwright";
import type { Driver, FullPuzzle } from "../driver";

const stage = (page: Page) => page.locator("[data-game-stage]");

/* Double Take: tap a cell in the first (top) panel of the picture on screen. */
async function tapCell(page: Page, cell: number) {
  await stage(page)
    .locator("[data-dt-panel]")
    .first()
    .locator(`rect[aria-label="Cell ${cell + 1}"]`)
    .click();
  await page.waitForTimeout(160);
}
const sceneCells = (puzzle: FullPuzzle, scene: number): number[] =>
  (puzzle.differences ?? [])
    .filter((d: { scene?: number }) => (d.scene ?? 0) === scene)
    .map((d: { cells: number[] }) => d.cells[0]);

/* A pointerdown press at the centre of a locator (keypads and cards that act on pointerdown). */
async function pressAt(page: Page, target: ReturnType<Page["locator"]>, settle = 120) {
  const box = await target.boundingBox();
  if (!box) throw new Error("press: no box");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.up();
  await page.waitForTimeout(settle);
}

/*
 * Eagle Eye: every grid's targets tapped (puzzle.targets, the server-side answer), then Submit (it waits out the
 * grid's short hold by itself: Playwright waits for the button to be enabled). Played from the start, so the draft
 * timeline the standard grades from is a real one.
 */
const symscan: Driver = {
  board: ".eye-grid",
  seedMid: () => ({ scanStage: 2, scanSel: [[], [], []] }),
  solveFromStart: true,
  solve: async ({ page, puzzle }) => {
    const grids: number[][] = puzzle.targets ?? [];
    for (const [g, cells] of grids.entries()) {
      for (const cell of cells) {
        await stage(page).getByRole("button", { name: `Cell ${cell + 1}`, exact: true }).first().click();
        await page.waitForTimeout(90);
      }
      await stage(page).getByRole("button", { name: "Submit", exact: true }).click();
      if (g < grids.length - 1) await page.waitForTimeout(350);
    }
  },
  solveShotsMs: [200, 600, 1000],
};

/* Double Take (spotRev 4): a picture stays until Next picture; the last locks in once its six and its hidden seventh are found, or on Done. */
const nextPicture = async (page: Page) => {
  await stage(page).getByRole("button", { name: "Next picture", exact: true }).click();
  await page.waitForTimeout(700);
};
const bonusOf = (puzzle: FullPuzzle) => (puzzle as { bonus?: { scene?: number; cells: number[] } }).bonus;

const spotdiff: Driver = {
  board: ".dt-arena",
  partial: async ({ page, puzzle }) => {
    // Picture 1 in full (with the hidden seventh when it is there: its double ring and star), then two of picture 2.
    const bonus = bonusOf(puzzle);
    for (const cell of sceneCells(puzzle, 0)) await tapCell(page, cell);
    if (bonus && (bonus.scene ?? 0) === 0) await tapCell(page, bonus.cells[0]!);
    await nextPicture(page);
    for (const cell of sceneCells(puzzle, 1).slice(0, 2)) await tapCell(page, cell);
  },
  solveFromStart: true,
  solve: async ({ page, puzzle }) => {
    const bonus = bonusOf(puzzle);
    const bonusScene = bonus ? (bonus.scene ?? 0) : -1;
    for (const cell of sceneCells(puzzle, 0)) await tapCell(page, cell);
    if (bonusScene === 0) await tapCell(page, bonus!.cells[0]!);
    await nextPicture(page);
    for (const cell of sceneCells(puzzle, 1)) await tapCell(page, cell);
    // The hidden seventh last: on the last picture it locks the round in; else Done does.
    if (bonusScene === 1) await tapCell(page, bonus!.cells[0]!);
    else await stage(page).getByRole("button", { name: "Done", exact: true }).click();
  },
  solveShotsMs: [500],
};

/* Tally: each tray's count (puzzle.counts) typed on the keypad, then Enter (both act on pointerdown). */
const countup: Driver = {
  board: ".tally-tray",
  seedMid: (puzzle) => ({
    countStage: 3,
    countAnswers: (puzzle.counts ?? []).slice(0, 3).map(String).concat([""]),
  }),
  solveFromStart: true,
  solve: async ({ page, puzzle }) => {
    const input = stage(page).locator('[data-game-controls="input"]');
    const counts: number[] = puzzle.counts ?? [];
    for (const [i, n] of counts.entries()) {
      for (const digit of String(n)) await pressAt(page, input.getByRole("button", { name: digit, exact: true }), 90);
      await pressAt(page, input.getByRole("button", { name: "Enter", exact: true }), i < counts.length - 1 ? 500 : 0);
    }
  },
  solveShotsMs: [200, 600, 1000],
};

/*
 * Matchmaker: a flawless memory: the gold pair first (its window), then every other pair, each card pressed (cards act
 * on pointerdown). Matching cards are grouped by face and taken two at a time.
 */
const pairmatch: Driver = {
  solveFromStart: true,
  solve: async ({ page, puzzle }) => {
    type Card = { shape: string; colour: string };
    const face = (c: Card) => `${c.colour} ${c.shape}`;
    const groups = new Map<string, number[]>();
    (puzzle.cards as Card[]).forEach((card, i) => groups.set(face(card), [...(groups.get(face(card)) ?? []), i]));
    const pairs: number[][] = [];
    const gold = puzzle.gold ? face(puzzle.gold as Card) : null;
    for (const [key, cells] of groups) {
      const list: number[][] = [];
      for (let i = 0; i + 1 < cells.length; i += 2) list.push([cells[i]!, cells[i + 1]!]);
      if (key === gold) pairs.unshift(...list);
      else pairs.push(...list);
    }
    const cards = stage(page).locator("[data-pair-card]");
    for (const [a, b] of pairs) {
      await pressAt(page, cards.nth(a), 100);
      await pressAt(page, cards.nth(b), 160);
    }
  },
  solveShotsMs: [200, 600, 1000],
};

export const ATTENTION_DRIVERS: Record<string, Driver> = { symscan, spotdiff, countup, pairmatch };
