import type { Play, Pt } from "../lib";

/** The pen rides this far above the thumb (PEN_LIFT in src/puzzles/roundTrip.tsx). */
const LIFT = 46;

export default (async (d) => {
  const { solution } = d.puzzle as { solution: number[] };
  const town = async (i: number): Promise<Pt> => {
    const [x, y] = await d.pt(d.page.locator(`[data-game-region] [data-town="${i}"] circle`).first());
    return [x, y];
  };
  /** Where the thumb is for the pen to be on a town. */
  const under = async (i: number): Promise<Pt> => {
    const [x, y] = await town(i);
    return [x, y + LIFT];
  };
  const drag = async (from: number, to: number[], leg: number, after: number) => d.drag([await under(from), ...(await Promise.all(to.map(under)))], leg * to.length, { hold: 250, end: 200, after });
  await d.clip("Drag from S to every town", async () => {
    await d.wait(600);
    await drag(0, [1, 2, 3], 1000, 700);
  });
  await d.clip("Lift and carry on any time", async () => {
    await d.wait(1300);
    await drag(3, [8, 5], 900, 500);
  });
  await d.clip("Legs cross? Look again", async () => {
    await d.wait(500);
    await drag(5, [6], 1000, 1200);
    await d.tap(d.text(/^Undo$/), { after: 700 });
    await drag(5, [7], 600, 700);
  });
  await d.tap(d.text(/^Clear$/), { hold: 20, after: 150 });
  for (const [i, t] of solution.slice(1).entries()) await d.drag([await under(solution[i]!), await under(t)], 120, { after: 40 });
  await d.wait(700);
  await d.clip("Close the loop, press Finish", async () => {
    await d.wait(700);
    await drag(solution.at(-1)!, [0], 900, 900);
    await d.tap(d.text(/^Finish$/), { after: 2600 });
  });
}) satisfies Play;
