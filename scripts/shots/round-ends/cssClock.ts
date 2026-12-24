import type { DriverCtx } from "../driver";

/**
 * The compare tool holds the page's clock and moves it by hand, but a CSS animation runs on the browser's own timeline and
 * would be caught wherever real time had taken it. From here on every animation of the scene and the box is set each frame
 * to the page clock's age of it, so "half way" and "settled" are those moments. Every end's `play` goes through `held`.
 */
async function cssOnPageClock({ page }: DriverCtx): Promise<void> {
  await page.evaluate(() => {
    const born = new Map<Animation, number>();
    const step = () => {
      const now = performance.now();
      for (const a of document.getAnimations()) {
        const on = (a.effect as KeyframeEffect | null)?.target;
        if (!on?.closest("[data-word-scene], [data-round-end-box]")) continue;
        if (!born.has(a)) born.set(a, now);
        a.pause();
        a.currentTime = now - born.get(a)!;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

/** An end's play with its finish on the page's clock. */
export const held = (play?: (ctx: DriverCtx) => Promise<void>) => async (ctx: DriverCtx): Promise<void> => {
  await cssOnPageClock(ctx);
  await play?.(ctx);
};
