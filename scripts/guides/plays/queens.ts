import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

export default (async (d, notes) => {
  const { solution, regions, size } = d.puzzle as { solution: number[]; regions: number[]; size: number };
  const at = (i: number) => `[data-cell="${i}"]`;
  const of = (r: number) => regions.flatMap((v, i) => (v === r ? [i] : []));
  const col = (i: number) => i % size;
  const want = (what: string, ok: boolean) => {
    if (!ok) throw new Error(what);
  };
  const first = 31;
  want("31 is not a region of one square", of(regions[first]!).length === 1);
  await d.wait(600);
  notes.board = await pageBox(d, [at(0), at(size * size - 1)]);
  await d.clip("control", async () => {
    await d.wait(500);
    await d.tap(at(first - 1), { after: 900 });
    await d.tap(at(first), { after: 420 });
    await d.tap(at(first), { after: 1300 });
  });
  // Corner to corner: both turn red. Tapped again, it is gone.
  await d.clip("touch", async () => {
    await d.wait(400);
    await d.tap(at(first + 6), { after: 300 });
    await d.tap(at(first + 6), { after: 1700 });
    await d.tap(at(first + 6), { after: 700 });
  });
  notes.pair = await pageBox(d, [at(first), at(first + 6)]);
  // Red lies in the left column alone, so that column's crown is red's: pink is left with one square.
  const red = of(0);
  const pink = of(5);
  const left = pink.filter((i) => col(i) !== 0);
  want("red is not in one column", red.every((i) => col(i) === 0));
  want("pink has more than one square left", left.length === 1 && solution.includes(left[0]!));
  notes.red = await pageBox(d, red.map(at));
  notes.column = await pageBox(d, [at(0), at((size - 1) * size)]);
  const shut = pink.filter((i) => col(i) === 0);
  notes.shut = await pageBox(d, shut.map(at));
  notes.pink = await pageBox(d, [at(left[0]!)]);
  await d.clip("claim", async () => {
    await d.wait(400);
    for (const i of shut) await d.tap(at(i), { after: 350 });
    await d.tap(at(left[0]!), { after: 300 });
    await d.tap(at(left[0]!), { after: 1300 });
  });
  for (const q of solution) {
    if (q === first || q === left[0]) continue;
    await d.tap(at(q), { hold: 20, after: 40 });
    await d.tap(at(q), { hold: 20, after: 40 });
  }
  await d.wait(500);
}) satisfies GuidePlay;
