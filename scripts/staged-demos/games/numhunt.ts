import { ASCEND_ROW_LEVELS } from "../../../src/lib/duel/ascendRows";
import type { Play } from "../lib";

/** Played straight through (rows slide every 5 s): the stage keeps no state a cut could start from. */
export default (async (d) => {
  const order = (d.puzzle.spots as { n: number }[]).map((s) => s.n);
  const disc = (i: number) => `[aria-label="Circle ${order[i]}"]`;
  /** Waits until `ms` after slide `k` lands. */
  const after = async (k: number, ms: number) => {
    const clock = await d.page.evaluate(() => {
      const p = (window as never as { __sd: { props(): { phaseStartedAt: number } } }).__sd.props();
      return Date.now() - p.phaseStartedAt;
    });
    await d.wait(Math.max(0, k * ASCEND_ROW_LEVELS[24].moveMs + ms - clock));
  };
  await d.clip("Lowest first, then the next", async () => {
    await d.light("pulse", ["[data-ascend-dial] svg"], 700, { pad: 5 });
    await d.wait(700);
    for (let i = 0; i < 3; i++) await d.tap(disc(i), { after: 700 });
  });
  await d.clip("Lit rows slide along the arrows", async () => {
    await after(1, 1000);
    await d.tap(disc(3), { after: 700 });
    await d.tap(disc(4), { after: 700 });
  });
  await d.clip("Gold numbers stand still", async () => {
    await after(2, 1300);
  });
  await d.clip("Too high costs 5 points", async () => {
    await d.wait(300);
    await d.tap(disc(8), { after: 1500 });
    await d.tap(disc(5), { after: 1300 });
  });
}) satisfies Play;
