/**
 * The deal a stage was given, read off the running page (a dev build's React props). A recipe that asks for a real level
 * is handed no puzzle: the round is dealt in the page, so this is where it can be read.
 */
import type { DriverCtx } from "../driver";

export async function stageDeal<T>(page: DriverCtx["page"], selector: string): Promise<T> {
  await page.locator(selector).first().waitFor({ state: "attached", timeout: 15_000 });
  const deal = await page.evaluate((sel) => {
    type Fiber = { memoizedProps?: { puzzle?: unknown }; return?: Fiber };
    const el = document.querySelector(sel) as unknown as Record<string, Fiber>;
    let at: Fiber | undefined = el[Object.keys(el).find((k) => k.startsWith("__reactFiber$"))!];
    while (at && !at.memoizedProps?.puzzle) at = at.return;
    return at?.memoizedProps?.puzzle ?? null;
  }, selector);
  if (!deal) throw new Error(`no deal on ${selector}`);
  return deal as T;
}

/** After the last input on a held clock: let the app take the end in, so the tool finds the finish without jumping the clock. */
export async function letItEnd(page: DriverCtx["page"]): Promise<void> {
  for (let i = 0; i < 12; i++) {
    await page.clock.runFor(25);
    await page.waitForTimeout(40);
  }
}
