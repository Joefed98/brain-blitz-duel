import type { Play } from "../lib";

/** Played straight through (the discs move 15 s in): the stage keeps no state a cut could start from. */
export default (async (d) => {
  const order = (d.puzzle.spots as { n: number }[]).map((s) => s.n);
  const disc = (i: number) => `[aria-label="Circle ${order[i]}"]`;
  const left = () =>
    d.page.evaluate(() => {
      const p = (window as never as { __sd: { props(): { phaseStartedAt: number } } }).__sd.props();
      return 15_000 - (Date.now() - p.phaseStartedAt);
    });
  await d.clip("Lowest first, then the next", async () => {
    await d.light("pulse", ["[data-ascend-dial] svg"], 1200, { pad: 5 });
    await d.wait(1300);
    for (let i = 0; i < 3; i++) await d.tap(disc(i), { after: 1250 });
  });
  await d.clip("Too high costs 5 points", async () => {
    await d.wait(500);
    await d.tap(disc(7), { after: 1300 });
    await d.tap(disc(3), { after: 1200 });
    await d.tap(disc(4), { after: 900 });
  });
  await d.clip("Dial empty? They all move", async () => {
    await d.wait(500);
    await d.tap(disc(5), { after: 600 });
    await d.wait((await left()) + 1700);
    await d.tap(disc(6), { after: 1000 });
    await d.tap(disc(7), { after: 900 });
  });
}) satisfies Play;
