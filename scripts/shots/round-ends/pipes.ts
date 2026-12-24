import type { Page } from "playwright";
import { rotateMask, tileOpenings } from "../../../src/lib/duel/logic";
import { pipesSolutions } from "../../../src/lib/duel/pipesSolve.server";
import { quarterTurns } from "../../../src/lib/duel/pipesValve";
import type { PipesPuzzleData } from "../../../src/lib/duel/types";
import { centre, dealt, end } from "./_patternB";
import type { Recipes } from "./recipe";

type Turn = { cell: number; dir: 1 | -1 };

/** Every turn to the solution by its shorter way, the pipes nearest the valve first. */
function turns(full: PipesPuzzleData, solution: readonly number[]): Turn[] {
  const all = full.tiles.flatMap((tile, cell): Turn[] => {
    const now = tileOpenings(tile), to = solution[cell]! & 15, n = quarterTurns(now, to);
    return cell === full.source ? [] : Array.from({ length: n }, () => ({ cell, dir: rotateMask(now, n) === to ? 1 : -1 }));
  });
  const cols = full.cols ?? 5, d = (c: number) => Math.abs((c % cols) - (full.source % cols)) + Math.abs(Math.floor(c / cols) - Math.floor(full.source / cols));
  return all.sort((a, b) => d(a.cell) - d(b.cell));
}

async function turn(page: Page, list: readonly Turn[]): Promise<void> {
  for (const { cell, dir } of list) {
    const at = await centre(page, `[data-pipe-index="${cell}"]`);
    await page.mouse.click(at.x + dir * at.width * 0.25, at.y);
  }
}
const open = async (page: Page, full: PipesPuzzleData) => {
  const at = await centre(page, `[data-pipe-index="${full.source}"]`);
  await page.mouse.click(at.x, at.y);
};

/** Mid-play: the half of the pipes nearest the valve set, the valve open and `layers` layers in. */
const mid = (layers: number) => async ({ page }: { page: Page }) => {
  const full = await dealt<PipesPuzzleData>(page);
  const all = turns(full, pipesSolutions(full.tiles.map((t) => tileOpenings(t)), full.cols ?? 5, full.rows ?? 5, 1)[0]!);
  await turn(page, all.slice(0, Math.ceil(all.length * 0.7)));
  await open(page, full);
  await page.waitForTimeout(Math.max(0, layers * (full.layerMs ?? 1000) - 1_400));
};

export default {
  easy: { level: "easy", play: mid(3) },
  expert: { level: "expert", play: mid(6) },
  win: end(async ({ page, puzzle }) => {
    const full = puzzle as unknown as PipesPuzzleData;
    await turn(page, turns(full, full.solution!));
    await open(page, full);
    // The water takes a layer a second; the last one ends the round.
    await page.locator(".look[data-ending]").waitFor({ timeout: 40_000 });
  }),
  // One pipe far from the valve is never turned: the water spills there, and the clock ends the round.
  "loss-clock": end(async ({ page, puzzle }) => {
    const full = puzzle as unknown as PipesPuzzleData, all = turns(full, full.solution!), kept = all.at(-1)!.cell;
    await turn(page, all.filter((t) => t.cell !== kept));
    await open(page, full);
    await page.waitForTimeout(6_000);
  }),
} satisfies Recipes;
