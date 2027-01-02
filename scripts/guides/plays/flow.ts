import type { Pt } from "../../staged-demos/lib";
import { moveFinger } from "../../staged-demos/games/unblock";
import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

const SIZE = 9;
/** Lines on a fresh board, then the corners: a line through a corner square uses both its neighbours, so a marble beside it says whose it is. */
export default (async (d, notes) => {
  const { pairs, solution, bridges } = d.puzzle as { pairs: { colour: string; a: number; b: number }[]; solution: number[][]; bridges: number[] };
  const at = (c: number) => `[data-chroma-cell="${c}"]`;
  const centre: Pt[] = [];
  for (let c = 0; c < SIZE * SIZE; c++) centre.push(await d.pt(at(c)));
  const cells = (colour: string) => {
    const i = pairs.findIndex((p) => p.colour === colour);
    return solution[i]![0] === pairs[i]!.a ? solution[i]! : [...solution[i]!].reverse();
  };
  const draw = async (colour: string, perCell: number, after: number) => {
    const points = cells(colour).map((c) => centre[c]!);
    await d.press(points[0]!);
    if (perCell < 60) for (const p of points.slice(1)) await d.move(p);
    else {
      await d.wait(160);
      await moveFinger(d, points, perCell * (points.length - 1));
      await d.wait(100);
    }
    await d.release();
    await d.wait(after);
  };
  // Each corner named here is nobody's marble, and has a marble of its line's colour beside it.
  const corners = { GREEN: 0, LIME: 8, SILVER: 72 };
  const ends = new Map(pairs.flatMap((p) => [[p.a, p.colour], [p.b, p.colour]] as const));
  for (const [colour, c] of Object.entries(corners)) {
    const beside = [c % SIZE ? c - 1 : c + 1, c < SIZE ? c + SIZE : c - SIZE];
    d.log(`corner ${c}: beside it ${beside.map((n) => ends.get(n)).join(", ")}`);
    if (ends.has(c) || !beside.some((n) => ends.get(n) === colour) || !cells(colour).includes(c)) throw new Error(`corner ${c} does not give ${colour} away`);
    notes[`corner.${colour.toLowerCase()}`] = await pageBox(d, [at(c)]);
    notes[`marble.${colour.toLowerCase()}`] = await pageBox(d, [at(beside.find((n) => ends.get(n) === colour)!)]);
  }
  notes.board = await pageBox(d, [at(0), at(SIZE * SIZE - 1)]);
  notes.bridge = await pageBox(d, [at(bridges[0]!)], 2);
  await d.wait(600);
  await d.clip("join", async () => {
    await d.wait(400);
    await draw("ORANGE", 260, 350);
    await draw("BLUE", 300, 600);
  });
  await d.clip("bridge", async () => {
    await d.wait(250);
    await draw("TEAL", 160, 350);
    await draw("PINK", 160, 900);
  });
  await d.clip("corners", async () => {
    await d.wait(300);
    await draw("GREEN", 120, 350);
    await draw("LIME", 160, 350);
    await draw("SILVER", 200, 1000);
  });
  for (const colour of ["PURPLE", "RED", "BROWN"]) await draw(colour, 40, 60);
  await d.wait(600);
  await d.clip("goal", async () => {
    await d.wait(400);
    await draw("YELLOW", 190, 2200);
  });
}) satisfies GuidePlay;
