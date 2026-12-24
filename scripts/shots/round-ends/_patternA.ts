/** What the six Pattern part A recipes share: the deal the page is showing, and moves as a thumb makes them. */
import type { Page } from "playwright";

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

/** The dealt board's entry in its bank, matched on the fields that make the board. */
export function banked<T extends object>(boards: readonly T[], deal: Partial<T>, fields: readonly (keyof T)[]): T {
  const key = (b: Partial<T>) => JSON.stringify(fields.map((f) => b[f]));
  const hit = boards.find((b) => key(b) === key(deal));
  if (!hit) throw new Error("the dealt board is not in its bank");
  return hit;
}

export async function tap(page: Page, selector: string, times = 1, settle = 40): Promise<void> {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`no box for ${selector}`);
  for (let i = 0; i < times; i++) {
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForTimeout(settle);
  }
}

/** One finger down at the first point, along the rest, and up. */
export async function stroke(page: Page, points: readonly { x: number; y: number }[], steps = 2): Promise<void> {
  await page.mouse.move(points[0]!.x, points[0]!.y);
  await page.mouse.down();
  for (const p of points.slice(1)) await page.mouse.move(p.x, p.y, { steps });
  await page.mouse.up();
}

/**
 * Ties the page's CSS animations to its own clock from here on. The compare tool stops that clock and moves it by hand, but
 * CSS runs on real time, so without this its half-way and settled frames of a CSS-drawn finish are taken too early.
 */
export async function onPageClock(page: Page): Promise<void> {
  await page.evaluate(() => {
    const seen = new WeakMap<Animation, number>();
    setInterval(() => {
      const now = performance.now();
      for (const a of document.querySelector("[data-round-layout]")?.getAnimations({ subtree: true }) ?? []) {
        if (!seen.has(a)) seen.set(a, now - Number(a.currentTime ?? 0));
        else if (a.playState === "running") a.pause();
        if (a.playState === "paused") a.currentTime = now - seen.get(a)!;
      }
    }, 40);
  });
}

const STEP = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] } as const;

/** One swipe across the middle of `selector`. */
export async function swipe(page: Page, selector: string, dir: string): Promise<void> {
  const box = (await page.locator(selector).first().boundingBox())!;
  const [dx, dy] = STEP[dir as keyof typeof STEP], x = box.x + box.width / 2, y = box.y + box.height / 2;
  await stroke(page, [{ x: x - dx * 50, y: y - dy * 50 }, { x: x + dx * 50, y: y + dy * 50 }], 4);
}
