import type { Play } from "../lib";

/** The one-square region's crown first: it can stand nowhere else. */
export default (async (d) => {
  const { solution } = d.puzzle as { solution: number[] };
  const at = (i: number) => `[data-cell="${i}"]`;
  const first = 31;
  await d.clip("Tap twice for a crown", async () => {
    await d.wait(700);
    await d.tap(at(first), { after: 1000 });
    await d.tap(at(first), { after: 2000 });
  });
  await d.clip("One tap rules a square out", async () => {
    await d.wait(500);
    await d.tap(at(first - 1), { after: 900 });
    await d.tap(at(first + 1), { after: 900 });
    await d.tap(at(first - 8), { after: 1400 });
  });
  await d.clip("Crowns never touch", async () => {
    await d.wait(600);
    await d.tap(at(first + 6), { after: 500 });
    await d.tap(at(first + 6), { after: 1700 });
    await d.tap(d.text(/^Undo$/), { after: 1100 });
  });
  const last = [36, 47];
  for (const q of solution) {
    if (q === first || last.includes(q)) continue;
    await d.tap(at(q), { hold: 20, after: 40 });
    await d.tap(at(q), { hold: 20, after: 40 });
  }
  await d.wait(500);
  await d.clip("One each: row, column, region", async () => {
    await d.wait(700);
    for (const q of last) {
      await d.tap(at(q), { after: 350 });
      await d.tap(at(q), { after: q === last[1] ? 2400 : 700 });
    }
  });
}) satisfies Play;
