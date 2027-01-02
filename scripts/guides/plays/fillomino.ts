import { readFileSync } from "node:fs";
import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** The demo's first moves without its slip, then the square they make sure: a number boxed in on three sides, found on the board. */
export default (async (d, notes) => {
  const { solution, givens, size } = d.puzzle as { solution: number[]; givens: number[]; size: number };
  const cell = (i: number) => d.page.locator(`[data-game-region] [data-fm-cell="${i}"]`);
  const key = (n: number) => d.page.locator(`[data-game-region] [data-fillomino-tool="${n}"]`);
  const now = givens.slice();
  const near = (i: number) => [i >= size ? i - size : -1, i % size < size - 1 ? i + 1 : -1, i < size * (size - 1) ? i + size : -1, i % size ? i - 1 : -1].filter((j) => j >= 0);
  await d.wait(600);
  notes.board = await pageBox(d, [cell(0), cell(size * size - 1)]);
  await d.clip("three", async () => {
    await d.wait(500);
    await d.tap(key(3), { after: 500 });
    await d.drag([cell(2), cell(4)], 800, { hold: 150, end: 120, after: 1100 });
  });
  for (const i of [2, 4]) now[i] = 3;
  const [blank, given] = [9, 48];
  notes.blank = await pageBox(d, [cell(blank)]);
  notes.given = await pageBox(d, [cell(given)]);
  await d.clip("badge", async () => {
    await d.wait(400);
    await d.tap(key(givens[given]!), { after: 600 });
    await d.tap(cell(blank), { after: 1200 });
  });
  now[blank] = givens[given]!;
  // A 2 alone with one empty neighbour and no other 2 beside it can only grow there.
  const two = now.findIndex((v, i) => v === 2 && near(i).filter((j) => now[j] === 0).length === 1 && near(i).every((j) => now[j] !== 2));
  const out = near(two).find((j) => now[j] === 0)!;
  if (two < 0 || solution[out] !== 2) throw new Error("no 2 has one way out");
  d.log(`the 2 at ${two} can only grow to ${out}`);
  notes.two = await pageBox(d, [cell(two)]);
  notes.out = await pageBox(d, [cell(out)]);
  await d.clip("one way", async () => {
    await d.wait(500);
    await d.tap(key(2), { after: 600 });
    await d.tap(cell(out), { after: 1400 });
  });
  now[out] = 2;
  const last = [32, 39, 46];
  for (let n = 1; n <= 9; n++) {
    const cells = solution.flatMap((v, i) => (v === n && !now[i] && !last.includes(i) ? [i] : []));
    if (!cells.length) continue;
    await d.tap(key(n), { hold: 20, after: 40 });
    for (const c of cells) await d.tap(cell(c), { hold: 20, after: 40 });
  }
  await d.wait(1000);
  await d.clip("goal", async () => {
    await d.wait(400);
    await d.tap(key(4), { after: 500 });
    await d.drag([cell(last[0]!), cell(last[2]!)], 800, { hold: 150, end: 120, after: 2000 });
  });
  // The demo's play region was 2 px taller than today's. Touches are kept as shares of it, so they land on the same squares.
  return (log) => {
    const { h } = (JSON.parse(readFileSync("scripts/fixtures/staged-demos/fillomino.json", "utf8")) as { log: { h: number } }).log;
    if (Math.abs(h - log.h) > 2) throw new Error(`the play region is ${log.h} px tall, the demo's ${h}`);
    log.h = h;
  };
}) satisfies GuidePlay;
