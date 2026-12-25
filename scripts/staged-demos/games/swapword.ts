import type { Play } from "../lib";

export default (async (d) => {
  const tile = (i: number) => `[data-sw-tile="${i}"]`;
  await d.wait(500);
  await d.clip("Drag a tile onto another", async () => {
    await d.wait(800);
    // The E of the top word and the A of DECREE: both land where they belong.
    await d.drag([tile(2), tile(13)], 1200, { hold: 200, end: 450, after: 1600 });
  });
  await d.clip("Gold is right. Mint is close", async () => {
    await d.wait(300);
    for (const [k, i] of [2, 3, 1].entries()) await d.light("ring", [tile(i)], 1250, { pad: 2, delay: k * 1350 });
    await d.wait(4000);
  });
  await d.clip("Mint moves within its word", async () => {
    await d.wait(300);
    await d.tap(tile(3), { after: 1000 });
    await d.tap(tile(0), { after: 1700 });
  });
  // On to the last three, all in SLIM: M, S and I.
  for (const swap of "14-17 1-5 6-18 15-3 16-19 4-18 5-7".split(" ")) {
    const [a, b] = swap.split("-").map(Number) as [number, number];
    await d.tap(tile(a), { hold: 30, after: 60 });
    await d.tap(tile(b), { hold: 30, after: 450 });
  }
  await d.wait(1000);
  await d.clip("Few swaps score more", async () => {
    await d.wait(800);
    await d.drag([tile(19), tile(17)], 800, { hold: 150, end: 250, after: 1200 });
    await d.drag([tile(20), tile(19)], 700, { hold: 150, end: 250, after: 1900 });
  });
}) satisfies Play;
