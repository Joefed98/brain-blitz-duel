import type { Play } from "../lib";

export default (async (d) => {
  const order = (d.puzzle.spots as { n: number }[]).map((s) => s.n);
  const disc = (i: number) => `[aria-label="Circle ${order[i]}"]`;
  await d.wait(300);
  await d.clip("Lowest first, then the next", async () => {
    await d.wait(700);
    for (let i = 0; i < 3; i++) await d.tap(disc(i), { after: 1000 });
  });
  await d.clip("Too high costs 5 points", async () => {
    await d.wait(400);
    await d.tap(disc(7), { after: 1300 });
    await d.tap(disc(3), { after: 1000 });
  });
  for (let i = 4; i < 7; i++) await d.tap(disc(i), { after: 250 });
  // The discs move 15 s into the round.
  const left = await d.page.evaluate(() => {
    const p = (window as never as { __sd: { props(): { phaseStartedAt: number } } }).__sd.props();
    return 15_000 - (Date.now() - p.phaseStartedAt);
  });
  await d.wait(Math.max(0, left - 2600));
  await d.clip("Dial empty? They all move", async () => {
    await d.wait(4100);
    await d.tap(disc(7), { after: 1100 });
  });
}) satisfies Play;
