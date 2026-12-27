import type { Play } from "../lib";

export default (async (d) => {
  /** A brick by its pyramid (0 the top one) and its place from the top. */
  const brick = (side: 0 | 1, cell: number) => `[data-np-pair-cell="${side}:${cell}"]`;
  /** The tray's nth stone, in the order dealt. */
  const stone = (i: number) => `[data-np-stone="${i}"]`;
  const check = d.text(/^Check$/);
  const put = (i: number, side: 0 | 1, cell: number) => d.drag([stone(i), brick(side, cell)], 90, { after: 90 });
  await d.wait(500);
  await d.clip("Two bricks add to the one above", async () => {
    await d.wait(900);
    await d.drag([stone(5), brick(0, 3)], 1300, { hold: 200, end: 200, after: 1700 });
  });
  await d.clip("Joined bricks share one stone", async () => {
    await d.wait(700);
    await d.drag([stone(15), brick(0, 5)], 1500, { hold: 250, end: 200, after: 2300 });
  });
  // The rest, the bottom pyramid's 7 and 11 the wrong way round.
  for (const [i, side, cell] of [[2, 0, 4], [1, 0, 9], [4, 0, 10], [6, 0, 11], [0, 0, 12], [8, 0, 13], [3, 0, 14], [9, 1, 0], [14, 1, 1], [12, 1, 4], [11, 1, 5], [10, 1, 6]] as const) await put(i, side, cell);
  await d.wait(400);
  await d.clip("A failed Check costs points", async () => {
    await d.wait(1200);
    await d.tap(check, { after: 2600 });
  });
  await d.clip("Drag one onto another to swap", async () => {
    await d.wait(400);
    await d.drag([brick(1, 4), brick(1, 5)], 900, { hold: 200, end: 200, after: 900 });
    await d.tap(check, { after: 2800 });
  });
}) satisfies Play;
