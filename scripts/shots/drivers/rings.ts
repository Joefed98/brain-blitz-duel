import type { Driver, FullPuzzle } from "../driver";

/** ringsRev 5 (the gear train, comebacks build 2): the solution's turns are ring × 2, + 1 for right. */
const isGear = (full: FullPuzzle) => typeof full?.ringsRev === "number" && full.ringsRev >= 5;

async function gearTurn(page: import("playwright").Page, tap: number): Promise<void> {
  const ring = Math.floor(tap / 2);
  const box = await page.locator(`[data-game-stage] [data-rg-ring="${ring}"]`).first().boundingBox();
  if (!box) throw new Error("no ring");
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(60);
  await page.getByRole("button", { name: tap % 2 ? "Turn right" : "Turn left", exact: true }).first().click();
  await page.waitForTimeout(420);
}

// `ringTaps` stores encoded taps: ring * 2 + (clockwise ? 0 : 1); ring 0 is the innermost.
// The final tap is played for real: tap the ring on the deck to select it, then the turn button.
const taps = (full: { solution: number[] }) => full.solution;

/** Share of the deck's half-width at the middle of each ring's band (record = 0.86 of half). */
const BAND = [0.25, 0.42, 0.58, 0.74, 0.9].map((r) => r * 0.86);

export const driver: Driver = {
  board: '[data-game-arena="board"] svg, [data-game-stage] .rg-plate-wrap',
  seedMid: (full) => (isGear(full) ? {} : { ringTaps: taps(full).slice(0, Math.floor(taps(full).length / 2)) }),
  seedNearSolved: (full) => (isGear(full) ? {} : { ringTaps: taps(full).slice(0, -1) }),
  partial: async ({ page, puzzle: full }) => {
    if (!isGear(full)) return;
    const first = (full.solution as number[])[0];
    if (first !== undefined) await gearTurn(page, first);
  },
  solveShotsMs: [200, 900, 1600],
  solve: async ({ page, puzzle: full }) => {
    if (isGear(full)) {
      // The solve starts a fresh run from the deal (seedNearSolved): every turn of the solution.
      for (const tap of full.solution as number[]) await gearTurn(page, tap);
      return;
    }
    const last = taps(full).at(-1)!;
    const ring = Math.floor(last / 2);
    const clockwise = last % 2 === 0;
    const box = await page
      .locator('[data-game-stage] [data-game-arena="board"] svg')
      .first()
      .boundingBox();
    if (!box) throw new Error("no deck");
    const half = box.width / 2;
    // Tap straight below the centre (clear of the tonearm in the top-right corner).
    await page.mouse.click(box.x + half, box.y + box.height / 2 + half * BAND[ring]!);
    await page.waitForTimeout(80);
    await page
      .getByRole("button", {
        name: clockwise ? "Rotate selected ring clockwise" : "Rotate selected ring anticlockwise",
        exact: true,
      })
      .first()
      .click();
  },
};
