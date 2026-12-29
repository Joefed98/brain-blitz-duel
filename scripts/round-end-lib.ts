/**
 * What a browser check needs to know of the December 2026 round end (docs/build-dec-2026/README.md), in one place: in
 * Practice a game with a registered finish plays it, then its performance box waits for its own Continue, and only then does
 * the reveal come. For a game with none these do nothing.
 */
import type { Page } from "playwright";

/** The performance box's one button, once everything in it has counted. */
export const BOX_CONTINUE = '[data-round-end-box][data-stage="ready"] button';

/** Presses the performance box's Continue if it is up and ready, as a player does. */
export async function pressBoxContinue(page: Page): Promise<void> {
  await page.evaluate(
    (button) => document.querySelector<HTMLElement>(button)?.click(),
    BOX_CONTINUE,
  );
}

/** Waits for `selector` (at most `timeout` ms in all, finish and box included), pressing Continue when the box asks. */
export async function waitThroughBox(page: Page, selector: string, timeout: number): Promise<void> {
  const until = Date.now() + timeout;
  while (Date.now() < until && !(await page.locator(selector).count())) {
    await pressBoxContinue(page);
    await page.waitForTimeout(200);
  }
  await page
    .locator(selector)
    .first()
    .waitFor({ timeout: Math.max(1, until - Date.now()) });
}
