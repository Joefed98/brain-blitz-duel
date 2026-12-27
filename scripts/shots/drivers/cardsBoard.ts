/**
 * Screenshot drivers for Arcade's Cards & Board games (30 Oct 2026). Mid-play: the start of the deal's own perfect
 * order (scripts/cards-board-oracles.ts) tapped through the canvas, so the frame shows a real run; Minesweeper also
 * flags a mine with the Flag switch. The "full" reveal swaps in the whole oracle run (a 200) for the breakdown lines.
 */
import { isPracticeGrade, type Driver, type DriverCtx } from "../driver";
import { encodeOracle, minesOracle } from "../../cards-board-oracles";
import { minesBoard, minesCellX, minesCellY, MINES_CELL, MINES_WORLD_H, MINES_WORLD_W, MINES_HIDDEN, minesweeperGame } from "../../../src/lib/arcade/minesweeper";
import { mahjongBridgeDeal, mahjongBridgeLevel, mahjongLayoutFor } from "../../../src/lib/arcade/mahjong";
import { mahjongSignedRect, mahjongSignedTable } from "../../../src/lib/arcade/cards/mahjongSigned.renderer";
import { signedView } from "../../../src/lib/arcade/cards/signedDeck.renderer";

const CANVAS = "[data-game-arena='canvas'] canvas";

async function tapWorld(ctx: DriverCtx, wx: number, wy: number, worldW: number, worldH: number): Promise<void> {
  const box = await ctx.page.locator(CANVAS).first().boundingBox();
  if (!box) throw new Error("no arena canvas");
  await ctx.page.mouse.click(box.x + (wx / worldW) * box.width, box.y + (wy / worldH) * box.height);
  await ctx.wait(90);
}

/** Presses an arena control button by its name (a pointer press at its centre, as a thumb does). */
async function pressButton(ctx: DriverCtx, name: string): Promise<void> {
  const box = await ctx.page.getByRole("button", { name, exact: true }).first().boundingBox();
  if (!box) throw new Error(`no ${name} button`);
  await ctx.page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await ctx.wait(120);
}

export const minesweeperDriver: Driver = {
  board: CANVAS,
  partial: async (ctx) => {
    const seed = ctx.puzzle.seed as number;
    for (const e of minesOracle(seed).slice(0, 14)) await tapWorld(ctx, minesCellX(e.a) + MINES_CELL / 2, minesCellY(e.a) + MINES_CELL / 2, MINES_WORLD_W, MINES_WORLD_H);
    // A flag on a mine next to the opened area, with the Flag switch.
    const board = minesBoard(seed);
    const s = minesweeperGame.init(seed);
    const mine = board.mines.findIndex((m, c) => m && s.open[c] === MINES_HIDDEN && c > board.start);
    await pressButton(ctx, "Flag");
    await tapWorld(ctx, minesCellX(mine) + MINES_CELL / 2, minesCellY(mine) + MINES_CELL / 2, MINES_WORLD_W, MINES_WORLD_H);
    await pressButton(ctx, "Reveal");
    await ctx.wait(250);
  },
  answer: (puzzle) => encodeOracle(puzzle.seed, minesOracle(puzzle.seed, 1, 20), "minesweeper"),
  // The solve (stage 12, 4 Dec 2026): the deal's own proof played through the dev audit hook (ArcadeCanvasStage reads
  // it), a reveal every 20 ticks on the dealt revision, so the board clears and its finish plays; it resolves when the
  // cleared run is sent to be graded.
  solveFromStart: true,
  audit: (puzzle, part) =>
    part === "solve" ? { events: minesOracle(puzzle.seed, 30, 20, Number(puzzle.minesRev) || 1).map((e) => ({ ...e, d: e.d ?? 0 })) } : null,
  solve: async ({ page }) => {
    await page.waitForRequest((r) => isPracticeGrade(r.url()), { timeout: 180_000 });
  },
};

/** The deal's own clearing order (mahjongRev 6 and 7), tapped on the signed table: `pairs` of it, the last one held first when `hold`. */
async function clearPairs(ctx: DriverCtx, pairs: number, gapMs: number, hold = false): Promise<void> {
  const { puzzle, page, wait } = ctx;
  const level = mahjongBridgeLevel(puzzle.level);
  const deal = mahjongBridgeDeal(puzzle.mahjongRev, puzzle.seed, level);
  const lay = mahjongLayoutFor({ rev: Number(puzzle.mahjongRev), ...deal });
  const box = await page.locator(CANVAS).first().boundingBox();
  if (!box) throw new Error("no arena canvas");
  const { h, u, k } = signedView(box);
  const at = (slot: number) => {
    const r = mahjongSignedRect(slot, lay, mahjongSignedTable(h, u, lay));
    return [box.x + (r.x + r.w / 2) * k, box.y + (r.y + 12) * k] as const;
  };
  for (const [i, [a, b]] of deal.order.slice(0, pairs).entries()) {
    await page.mouse.click(...at(a));
    await wait(gapMs / 2);
    if (hold && i === pairs - 1) {
      await page.mouse.move(...at(b));
      await page.mouse.down();
      await wait(600);
      return;
    }
    await page.mouse.click(...at(b));
    await wait(gapMs);
  }
}

export const mahjongDriver: Driver = {
  board: CANVAS,
  // A few pairs taken, then a matching pair held, so the frame shows what it frees.
  partial: (ctx) => clearPairs(ctx, 5, 200, true),
  solveFromStart: true,
  solve: (ctx) => clearPairs(ctx, 44, 420),
  solveShotsMs: [300, 800, 1200, 2000, 2900],
};
