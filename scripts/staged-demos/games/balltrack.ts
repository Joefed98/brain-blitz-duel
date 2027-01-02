import type { Play } from "../lib";

export default (async (d) => {
  const { start, solution, colours } = d.puzzle as { start: number[]; solution: number[]; colours: number[] };
  const [first, ...rest] = start.flatMap((s, i) => (s === solution[i] ? [] : [i])) as [number, ...number[]];
  const paddle = (i: number) => `[data-bt-target="${i}"]`;
  /** 0.6 s a marble (BT_MARBLE_S), then the board says how it went. */
  const run = colours.length * 600 + 250;
  await d.clip("Tap a paddle to turn it", async () => {
    await d.wait(700);
    await d.tap(paddle(first), { after: 1700 });
  });
  await d.clip("Each marble flips the paddles", async () => {
    await d.wait(500);
    await d.tap(".bt-go", { after: run });
  });
  await d.clip("A red ring: the first wrong cup", async () => {
    await d.wait(2900);
  });
  await d.clip("Every marble home on one Go", async () => {
    await d.wait(500);
    for (const i of rest) await d.tap(paddle(i), { after: i === rest.at(-1) ? 1000 : 450 });
    await d.tap(".bt-go", { after: run + 2000 });
  });
}) satisfies Play;
