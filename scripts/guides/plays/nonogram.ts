import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** The overlap, on the empty board: a column whose one run must cover its middle wherever it starts, worked out from its number. */
export default (async (d, notes) => {
  const { rows, cols, pattern } = d.puzzle as { rows: number[][]; cols: number[][]; pattern: boolean[] };
  const wide = cols.length;
  const at = (r: number, c: number) => d.page.locator(`[data-game-region] [data-nono-index="${r * wide + c}"]`);
  const high = rows.length;
  const c = cols.findIndex((runs) => runs.length === 1 && runs[0]! * 2 > high + 2 && runs[0]! < high);
  const run = cols[c]![0]!;
  // Started at the top it ends at run - 1; started at the bottom it begins at high - run: what both cover is sure.
  const [from, to] = [high - run, run - 1];
  for (let r = from; r <= to; r++) if (!pattern[r * wide + c]) throw new Error("the overlap is not in the picture");
  d.log(`column ${c + 1}: a ${run} in ${high}, sure from ${from + 1} to ${to + 1}`);
  await d.wait(600);
  notes.top = await pageBox(d, [at(0, c), at(run - 1, c)]);
  notes.bottom = await pageBox(d, [at(high - run, c), at(high - 1, c)]);
  notes.both = await pageBox(d, [at(from, c), at(to, c)]);
  notes.board = await pageBox(d, [at(0, 0), at(high - 1, wide - 1)]);
  await d.clip("overlap", async () => {
    await d.wait(700);
    await d.drag([at(from, c), at(to, c)], 800, { hold: 150, end: 150, after: 1300 });
  });
}) satisfies GuidePlay;
