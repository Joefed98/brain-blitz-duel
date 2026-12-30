/** An observer of arcadeFeedback, the same hook used by arcade-play-check.
 * No simulated inputs are injected here. A step never exceeds the
 * engine's catch-up budget. Visual times in these probes are game time. */
import type { Page } from "playwright";
interface Probe {
  __arcadeProbe: (s: { tick: number }) => void;
  latest?: { tick: number };
}
export async function arcadeClock<S extends { tick: number }>(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as Probe;
    w.__arcadeProbe = (s) => {
      w.latest = s;
    };
  });
  await page.clock.runFor(32);
  const read = () => page.evaluate(() => (window as unknown as Probe).latest!) as Promise<S>;
  const tick = () => page.evaluate(() => (window as unknown as Probe).latest?.tick ?? -1);
  const go = async (target: number) => {
    let t = await tick();
    let stalled = 0;
    if (t < 0) throw Error("The arcade stage did not report a frame");
    while (t < target) {
      const step = Math.min(120, Math.max(16, Math.floor(((target - t - 0.5) * 1000) / 60)));
      if (step < 20) await page.clock.runFor(step);
      else await page.clock.fastForward(step);
      const next = await tick();
      if (next === t && ++stalled > 8) throw Error("Stalled on tick " + t + " before " + target);
      if (next !== t) stalled = 0;
      t = next;
    }
    return t;
  };
  return { read, go, tick };
}
