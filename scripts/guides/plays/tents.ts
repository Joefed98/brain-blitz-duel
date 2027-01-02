import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";
import { orthNeighbours } from "../../../src/lib/duel/tents";

/** A square with trees on every open side can hold no tent, for it has no way out: so the tree beside it has one place left. */
export default (async (d, notes) => {
  const { trees, solution, size, height, colCounts } = d.puzzle as { trees: number[]; solution: number[]; size: number; height: number; colCounts: number[] };
  const at = (i: number) => `[data-tent-cell="${i}"]`;
  const near = (i: number) => orthNeighbours(i, size, height);
  const tree = 6;
  const shut = near(tree).find((c) => !trees.includes(c) && near(c).every((n) => trees.includes(n)))!;
  const left = near(tree).filter((c) => c !== shut && !trees.includes(c) && colCounts[c % size] !== 0);
  d.log(`tree ${tree}: ${near(tree)}; shut in ${shut}; left ${left}`);
  if (shut === undefined || left.length !== 1 || !solution.includes(left[0]!)) throw new Error("the tree has more than one place left");
  notes.shut = await pageBox(d, [at(shut)]);
  notes.tree = await pageBox(d, [at(tree)]);
  notes.left = await pageBox(d, [at(left[0]!)]);
  notes.below = await pageBox(d, [at(tree + size)]);
  notes.board = await pageBox(d, [at(0), at(size * height - 1)]);
  await d.wait(700);
  await d.clip("shut in", async () => {
    await d.wait(400);
    await d.tap(at(shut), { after: 900 });
    await d.tap(at(shut), { after: 800 });
    await d.tap(at(left[0]!), { after: 1600 });
  });
}) satisfies GuidePlay;
