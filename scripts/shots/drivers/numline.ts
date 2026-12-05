import type { Page } from "playwright";
import { NUMLINE_SCALE, numlineShare, numlineValue } from "@/lib/duel/numline";
import type { Driver } from "../driver";

const stage = (page: Page) => page.locator("[data-game-stage]");
/** Matches the Stage's SIDE inset: shares map onto the arena width minus 22 px each side. */
const SIDE = 22;
/** Numbers on each line (the fifth place sends the line away for its 950 ms clear, when no touch is taken). */
const PER_LINE = 5;

/*
 * Ballpark: touch the line at the value's true share (the arena maps clientX to a share), then Place. Since the
 * Number overhaul only a touch on the tape (at or below the line's top) moves the marker, so the touch is made on the
 * line itself; Place waits for the marker (Playwright waits for the button to be enabled).
 */
async function placeAt(page: Page, share: number, placed: number) {
  const arena = stage(page).locator('[data-game-arena="board"]').first();
  const box = await arena.boundingBox();
  const line = await stage(page).locator(".numline-line-in").first().boundingBox();
  if (!box || !line) throw new Error("Ballpark: no arena or line");
  const width = await arena.evaluate((el) => el.clientWidth);
  const x = box.x + SIDE + share * (width - 2 * SIDE);
  const y = line.y + line.height * 0.75;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 0.4, y);
  await page.mouse.move(x, y);
  await page.mouse.up();
  await page.waitForTimeout(120);
  await stage(page).getByRole("button", { name: /^place$/i }).click();
  await page.waitForTimeout((placed + 1) % PER_LINE === 0 ? 1200 : 260);
}

/** True shares in play order, from the full example (values are server-only in the app). */
function shares(puzzle: Record<string, any>): number[] {
  const out: number[] = [];
  puzzle.stages.forEach((s: { lo: number; hi: number }, i: number) => {
    for (const v of puzzle.values[i]) out.push(numlineShare(s, numlineValue(v)));
  });
  return out;
}

/** A placement as the stage stores it (whole parts of NUMLINE_SCALE). */
const stored = (share: number) => Math.round(share * NUMLINE_SCALE);

export const driver: Driver = {
  partial: async ({ page, puzzle }) => {
    const all = shares(puzzle);
    for (let i = 0; i < 3; i++) await placeAt(page, all[i]!, i);
  },
  // The solve: every number but the last placed exactly and the last one's marker set, so the one Place is the finish
  // (exact placements: a flawless run's score, which a pixel-rounded touch can miss).
  seedNearSolved: (puzzle) => {
    const all = shares(puzzle).map(stored);
    return { numlinePlacements: all.slice(0, -1), numlineMarker: all[all.length - 1] };
  },
  solve: async ({ page }) => {
    await stage(page).getByRole("button", { name: /^place$/i }).click();
  },
  solveShotsMs: [450],
};
