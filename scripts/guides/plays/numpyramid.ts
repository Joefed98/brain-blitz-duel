import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** Adding, taking away into a linked brick, then what that same stone settles in the other pyramid. */
export default (async (d, notes) => {
  const { solutions, pyramids } = d.puzzle as { solutions: number[][]; pyramids: { givens: (number | null)[]; tray: number[] }[] };
  const brick = (side: 0 | 1, cell: number) => `[data-np-pair-cell="${side}:${cell}"]`;
  const stone = (i: number) => `[data-np-stone="${i}"]`;
  const put = (i: number, side: 0 | 1, cell: number, ms = 90, after = 90) => d.drag([stone(i), brick(side, cell)], ms, { hold: ms > 200 ? 150 : 0, end: ms > 200 ? 120 : 0, after });
  /** The stone a brick needs, by its number in the trays (the top pyramid's first). */
  const tray = [...pyramids[0]!.tray.map((n) => [n, 0] as const), ...pyramids[1]!.tray.map((n) => [n, 1] as const)];
  const find = (n: number, from: 0 | 1) => tray.findIndex(([v, s]) => v === n && s === from);
  const [top, low] = [solutions[0]!, solutions[1]!];
  if (top[3] !== 8 + 9 || top[4] !== 9 + 10 || top[5] !== top[2]! - top[4]! || low[2] !== top[5] || low[4] !== low[2]! - low[5]! || low[5] !== 4 + 7) throw new Error("the sums are not these");
  await d.wait(700);
  for (const [name, side, cells] of [["five", 0, [2]], ["under", 0, [4]], ["linkTop", 0, [5]], ["linkLow", 1, [2]], ["right", 1, [5]], ["next", 1, [4]]] as const) notes[name] = await pageBox(d, cells.map((c) => brick(side, c)));
  notes.low = await pageBox(d, [brick(1, 0), brick(1, 6), brick(1, 9)]);
  await d.clip("add", async () => {
    await d.wait(400);
    await put(find(17, 0), 0, 3, 800, 500);
    await put(find(19, 0), 0, 4, 800, 700);
  });
  await d.clip("take", async () => {
    await d.wait(300);
    await put(find(18, 1), 0, 5, 1000, 1200);
  });
  await d.clip("link", async () => {
    await d.wait(300);
    await put(find(11, 1), 1, 5, 800, 500);
    await put(find(7, 1), 1, 4, 800, 1200);
  });
  for (const [i, side, cell] of [[2, 0, 4], [1, 0, 9], [4, 0, 10], [6, 0, 11], [0, 0, 12], [8, 0, 13], [3, 0, 14], [14, 1, 1], [10, 1, 6]] as const) if (cell !== 4 || side) await put(i, side, cell);
  await d.wait(500);
  await d.clip("goal", async () => {
    await d.wait(300);
    await put(find(32, 1), 1, 0, 800, 500);
    await d.tap(d.text(/^Check$/), { after: 2400 });
  });
}) satisfies GuidePlay;
