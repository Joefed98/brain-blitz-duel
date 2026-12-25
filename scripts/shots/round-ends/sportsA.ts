/** What Sports part A's four recipes share: the world's canvas, a thumb on it, and the run's own tick. */
import type { Page } from "playwright";

export interface Spot {
  x: number;
  y: number;
}

/** The play area's box on the screen. */
export async function arena(page: Page): Promise<{ x: number; y: number; width: number; height: number }> {
  const canvas = page.locator("[data-game-stage] canvas[data-arcade-canvas], [data-game-stage] canvas").last();
  await canvas.waitFor();
  const box = await canvas.boundingBox();
  if (!box) throw new Error("no play area");
  return box;
}

/** A point of the play area, by its share across and down. */
export async function at(page: Page, x: number, y: number): Promise<Spot> {
  const b = await arena(page);
  return { x: b.x + b.width * x, y: b.y + b.height * y };
}

/** A finger's path, `ms` long, held at its end unless it lifts. */
export async function stroke(page: Page, from: Spot, to: Spot, ms: number, lift: boolean): Promise<void> {
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  const steps = Math.max(3, Math.round(ms / 16));
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(from.x + ((to.x - from.x) * i) / steps, from.y + ((to.y - from.y) * i) / steps);
    await page.waitForTimeout(ms / steps);
  }
  if (lift) await page.mouse.up();
}

/** The score as the header has it now. */
export const scoreShown = (page: Page): Promise<string> => page.evaluate(() => document.querySelector("[data-frame-score] .game-frame-score-value")?.textContent ?? "");
