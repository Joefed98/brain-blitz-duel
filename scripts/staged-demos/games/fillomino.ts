import type { Play } from "../lib";

export default (async (d) => {
  const { solution, givens } = d.puzzle as { solution: number[]; givens: number[] };
  const at = (i: number) => `[data-fm-cell="${i}"]`;
  const key = (n: number) => `[data-fillomino-tool="${n}"]`;
  await d.clip("A 3 fills three squares", async () => {
    await d.wait(600);
    await d.tap(key(3), { after: 600 });
    await d.drag([at(2), at(4)], 800, { hold: 150, end: 120, after: 1500 });
  });
  await d.clip("Too big turns red", async () => {
    await d.wait(500);
    await d.tap(at(11), { after: 1800 });
    await d.tap(d.text(/^Undo$/), { after: 1000 });
  });
  await d.clip("Same badge, same number", async () => {
    await d.light("pulse", [at(48), at(9)], 1500, { pad: 2 });
    await d.wait(1500);
    await d.tap(key(6), { after: 600 });
    await d.tap(at(9), { after: 1500 });
  });
  const last = [32, 39, 46];
  const mine = new Set([2, 4, 9, ...last]);
  for (let n = 1; n <= 9; n++) {
    const cells = solution.flatMap((v, i) => (v === n && !givens[i] && !mine.has(i) ? [i] : []));
    if (!cells.length) continue;
    await d.tap(key(n), { hold: 20, after: 40 });
    for (const c of cells) await d.tap(at(c), { hold: 20, after: 40 });
  }
  await d.wait(1000);
  await d.clip("Fill every square to win", async () => {
    await d.wait(700);
    await d.tap(key(4), { after: 600 });
    await d.drag([at(last[0]!), at(last[2]!)], 800, { hold: 150, end: 120, after: 3000 });
  });
}) satisfies Play;
