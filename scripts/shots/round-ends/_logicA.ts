/** What the six Logic part A recipes share: the deal the page is showing, taps as a thumb makes them, and the ends' level. */
import type { Page } from "playwright";

type Level = "easy" | "medium" | "hard" | "expert";

/** The level the ends are played at: ROUND_END_LEVEL=expert plays the wins and losses on Expert boards instead of Easy. */
export const END_LEVEL = (process.env["ROUND_END_LEVEL"] ?? "easy") as Level;

/** The public deal of the live stage, read from the page's own React props (a dealt level's answer is never in it). */
export async function dealt<T>(page: Page, type: string): Promise<T> {
  const stage = `[data-game-stage] [data-look-a="${type}"]`;
  await page.locator(stage).first().waitFor({ state: "attached" });
  return page.evaluate((selector) => {
    const el = document.querySelector(selector) as unknown as Record<string, unknown>;
    const key = Object.keys(el).find((k) => k.startsWith("__reactFiber$"))!;
    type Fiber = { return: Fiber | null; memoizedProps: { puzzle?: unknown } | null };
    for (let f = el[key] as Fiber | null; f; f = f.return) if (f.memoizedProps?.puzzle) return JSON.parse(JSON.stringify(f.memoizedProps.puzzle));
    throw new Error(`no puzzle above ${selector}`);
  }, stage) as Promise<T>;
}

/** The centres of the matching elements, in document order (page px). */
export const centres = (page: Page, selector: string): Promise<{ x: number; y: number }[]> =>
  page.evaluate(
    (s) =>
      Array.from(document.querySelectorAll(s)).map((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      }),
    selector,
  );

/**
 * These finishes and boxes move in CSS, which runs on real time while the compare tool holds the page's clock and jumps it
 * by hand. From here each CSS animation is put where the page's clock says it is, so "half way" and "settled" are just that.
 * Without a held clock (real-time rounds) nothing is changed.
 */
export async function cssOnPageClock(page: Page): Promise<void> {
  // The tool stops the clock 20 ms ahead of a time it read a moment before, which a busy machine has already passed.
  const pauseAt = page.clock.pauseAt.bind(page.clock);
  page.clock.pauseAt = (time) => pauseAt(Number(time) + 800);
  await page.evaluate(() => {
    if (!("__pwClock" in window)) return;
    const began = new Map<Animation, number>();
    const step = () => {
      const now = performance.now();
      for (const a of document.getAnimations()) {
        if (!(a instanceof CSSAnimation) || a.playState === "finished") continue;
        if (!began.has(a)) began.set(a, now);
        const at = now - began.get(a)!;
        if (at >= Number(a.effect!.getComputedTiming().endTime)) a.finish();
        else {
          a.pause();
          a.currentTime = at;
        }
      }
      requestAnimationFrame(step);
    };
    step();
  });
}
