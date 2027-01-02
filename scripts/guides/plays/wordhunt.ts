import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** One round: DINE, GOING through the gold tile, ORANGE and then ORANGES on the same path, and ROWED past the target. */
export default (async (d, notes) => {
  const cell = (i: number) => `[data-cell="${i}"]`;
  const path = (word: string) => (d.puzzle.words as { word: string; path: number[] }[]).find((w) => w.word === word)!.path;
  const trace = (word: string, ms: number, after: number) => d.drag(path(word).map(cell), ms, { hold: 120, end: 300, after });
  const [one, two] = [path("ORANGE"), path("ORANGES")];
  if (one.join() !== two.slice(0, -1).join() || !one.includes(d.puzzle.golden)) throw new Error("ORANGES is not ORANGE and one tile more");
  await d.wait(600);
  notes.gold = await pageBox(d, [cell(d.puzzle.golden)]);
  notes.ess = await pageBox(d, [cell(two.at(-1)!)]);
  notes.word = await pageBox(d, ["[data-fg-submit]"]);
  await d.clip("control", async () => {
    await d.wait(500);
    await trace("DINE", 1100, 1300);
  });
  await d.clip("gold", async () => {
    await d.wait(350);
    await trace("GOING", 1500, 1400);
  });
  await d.clip("orange", async () => {
    await d.wait(350);
    await trace("ORANGE", 1300, 900);
    await trace("ORANGES", 1400, 1600);
  });
  await d.clip("goal", async () => {
    await d.wait(350);
    await trace("ROWED", 1000, 2200);
  });
}) satisfies GuidePlay;
