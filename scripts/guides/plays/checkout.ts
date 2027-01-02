import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

const DOUBLE = 77, TREBLE = 47, SINGLE = 62;

/** The round finished the right way: 41 on double 20, so that the 11 is still open for 22. */
export default (async (d, notes) => {
  const wedges = d.puzzle.stages[0].wedges as number[];
  const box = (await d.page.locator("[data-game-region] .ncl-board").first().boundingBox())!;
  const at = (n: number, out: number): [number, number] => {
    const a = ((wedges.indexOf(n) * 18 - 90) * Math.PI) / 180;
    return [box.x + ((100 + out * Math.cos(a)) / 200) * box.width, box.y + ((100 + out * Math.sin(a)) / 200) * box.height];
  };
  const throwAt = (n: number, from: number, to: number, after: number) => d.drag([at(n, from), at(n, to)], 300, { hold: 180, end: 300, after });
  const quick = async (n: number, out: number, after: number) => d.tap(n ? at(n, out) : at(20, 0), { hold: 60, after });
  await d.wait(600);
  const [x, y] = await pageBox(d, [d.page.locator("[data-game-region] .ncl-board").first()]);
  const spot = (n: number, out: number, r: number) => {
    const p = at(n, out);
    return [p[0] - box.x + x - r, p[1] - box.y + y - r, 2 * r, 2 * r];
  };
  notes.d11 = spot(11, DOUBLE, 19);
  notes.d20 = spot(20, DOUBLE, 19);
  await quick(15, DOUBLE, 1900);
  await quick(20, DOUBLE, 500);
  await quick(13, TREBLE, 500);
  await quick(0, 0, 1900);
  await quick(18, DOUBLE, 2200);
  await d.clip("save", async () => {
    await d.wait(500);
    await throwAt(1, 30, SINGLE, 600);
    await throwAt(20, SINGLE, DOUBLE, 1900);
  });
  await d.clip("last", async () => {
    await d.wait(300);
    await throwAt(11, SINGLE, DOUBLE, 2000);
  });
  d.log(await d.page.evaluate(() => document.querySelector("[data-game-region]")!.textContent!.slice(0, 200)));
}) satisfies GuidePlay;
