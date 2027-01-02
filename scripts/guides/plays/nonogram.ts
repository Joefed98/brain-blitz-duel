import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** The overlap, on the empty board: a row whose one run must cover its middle wherever it starts, worked out from its number. */
export default (async (d, notes) => {
  const { rows, cols, pattern } = d.puzzle as { rows: number[][]; cols: number[][]; pattern: boolean[] };
  const wide = cols.length;
  const at = (r: number, c: number) => d.page.locator(`[data-game-region] [data-nono-index="${r * wide + c}"]`);
  const r = rows.findIndex((runs, i) => i > 2 && runs.length === 1 && runs[0]! * 2 > wide + 2 && runs[0]! < wide - 1);
  const run = rows[r]![0]!;
  // Started at the left it ends at run - 1; started at the right it begins at wide - run: what both cover is sure.
  const [from, to] = [wide - run, run - 1];
  for (let c = from; c <= to; c++) if (!pattern[r * wide + c]) throw new Error("the overlap is not in the picture");
  d.log(`row ${r + 1}: a ${run} in ${wide}, sure from ${from + 1} to ${to + 1}`);
  await d.wait(600);
  notes.left = await pageBox(d, [at(r, 0), at(r, run - 1)]);
  notes.right = await pageBox(d, [at(r, wide - run), at(r, wide - 1)]);
  notes.both = await pageBox(d, [at(r, from), at(r, to)]);
  notes.board = await pageBox(d, [at(0, 0), at(rows.length - 1, wide - 1)]);
  await d.clip("overlap", async () => {
    await d.wait(700);
    await d.drag([at(r, from), at(r, to)], 800, { hold: 150, end: 150, after: 1300 });
  });
}) satisfies GuidePlay;
