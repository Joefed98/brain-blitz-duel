/** What the six Logic part B recipes share: the deal the page is showing, and taps as a thumb makes them. */
import type { Page } from "playwright";
import { cssOnPageClock } from "./_logicA";

/** The public deal of the live stage, read from the page's own React props (a dealt level's answer is never in it). */
export async function dealt<T>(page: Page, selector: string): Promise<T> {
  await page.locator(selector).first().waitFor({ state: "attached" });
  return page.evaluate((sel) => {
    const el = document.querySelector(sel) as unknown as Record<string, unknown>;
    const key = Object.keys(el).find((k) => k.startsWith("__reactFiber$"))!;
    type Fiber = { return: Fiber | null; memoizedProps: { puzzle?: unknown } | null };
    for (let f = el[key] as Fiber | null; f; f = f.return) if (f.memoizedProps?.puzzle) return JSON.parse(JSON.stringify(f.memoizedProps.puzzle));
    throw new Error(`no puzzle above ${sel}`);
  }, selector) as Promise<T>;
}

export async function tap(page: Page, selector: string, times = 1): Promise<void> {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  for (let i = 0; i < times; i++) {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(25);
  }
}

/** An end's play with its CSS on the page's clock (see _logicA.ts), so the sheets show the finish and the box as they settle. */
export const ending =
  (play: (page: Page) => Promise<void>) =>
  async ({ page }: { page: Page }) => {
    await cssOnPageClock(page);
    // The button's fade is a transition, which still runs on real time: shown at once.
    await page.addStyleTag({ content: "[data-round-end-box] button { transition: none !important; }" });
    await play(page);
  };
