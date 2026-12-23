/**
 * Ball Tracker, the Logic puzzle (btRev 11, comebacks build 2, 18 Dec 2026): the solve taps each paddle group whose
 * start differs from the example's solving start (a linked pair once, by its lower paddle), then presses Go; the frames
 * are taken as the run plays and lands (0.6 s a marble). Mid-play taps the first change only.
 */
import { btlBoard, btlGroups, btlLevelOf } from "../../../src/lib/duel/ballTrackLogic";
import { STAGE, type Driver, type FullPuzzle } from "../driver";

function changes(p: FullPuzzle): number[] {
  // One tap per group (a linked pair flips together, so both its paddles differ or neither does).
  return btlGroups(btlBoard(btlLevelOf(p.level))).filter((i) => (p.start as number[])[i] !== (p.solution as number[])[i]);
}

const target = (i: number) => `${STAGE} [data-bt-target="${i}"]`;

export const balltrackDriver: Driver = {
  board: `${STAGE} [data-bt-board]`,
  partial: async ({ page, puzzle }) => {
    const c = changes(puzzle);
    if (c.length) await page.locator(target(c[0]!)).first().click();
  },
  solve: async ({ page, puzzle, wait }) => {
    for (const i of changes(puzzle).slice(1)) await page.locator(target(i)).first().click();
    await wait(300);
    await page.locator(`${STAGE} .bt-go`).first().click();
  },
  solveShotsMs: [1500, 3500, 4100],
};
