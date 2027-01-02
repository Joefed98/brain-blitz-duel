import type { Pt } from "../../staged-demos/lib";
import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** The region with 1 in it needs one crossing, so its nine squares are filled before the path leaves it; then the rest. */
export default (async (d, notes) => {
  const { solution } = d.puzzle as { solution: number[] };
  const at = (i: number) => d.pt(`[data-trail-cell="${i}"]`);
  const points = async (cells: number[]) => {
    const out: Pt[] = [];
    for (const c of cells) out.push(await at(c));
    return out;
  };
  await d.wait(600);
  notes.region = await pageBox(d, [`[data-trail-cell="2"]`, `[data-trail-cell="14"]`]);
  notes.left = await pageBox(d, [`[data-trail-cell="12"]`]);
  d.log(solution.join(" "), JSON.stringify(notes), await d.page.evaluate(() => document.querySelector("[data-game-region]")!.textContent));
  await d.clip("whole", async () => {
    await d.wait(500);
    await d.drag(await points(solution.slice(0, 9)), 2300, { hold: 200, end: 150, after: 700 });
    await d.drag(await points(solution.slice(8)), 2600, { hold: 150, end: 150, after: 1700 });
  });
}) satisfies GuidePlay;
