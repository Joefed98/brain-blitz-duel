import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** Turning a pipe each way, then the top row: pipes that have one way only to face, because no opening may point off the board. */
export default (async (d, notes) => {
  const { tiles, solution, cols, rows } = d.puzzle as { tiles: { sides: number }[]; solution: number[]; cols: number; rows: number };
  const quarter = (m: number) => ((m << 1) | (m >> 3)) & 15;
  const cell = (i: number) => `[data-pipe-cell="${i}"]`;
  const need = (i: number) => {
    let m = tiles[i]!.sides;
    for (const t of [0, 1, 2, -1]) {
      if (m === (solution[i]! & 15)) return t;
      m = quarter(m);
    }
    return 0;
  };
  /** The sides (N 1, E 2, S 4, W 8) a pipe may not point to, and the ways it then has to face. */
  const off = (i: number) => (i < cols ? 1 : 0) | (i % cols === cols - 1 ? 2 : 0) | (i >= cols * (rows - 1) ? 4 : 0) | (i % cols === 0 ? 8 : 0);
  const ways = (i: number) => {
    const out = new Set<number>();
    for (let k = 0, m = tiles[i]!.sides; k < 4; k++, m = quarter(m)) if (!(m & off(i))) out.add(m);
    return [...out];
  };
  const turn = async (i: number, after: number) => {
    await d.press(cell(i), need(i) > 0 ? 0.78 : 0.22);
    await d.wait(110);
    await d.release();
    await d.wait(after);
  };
  const [right, left] = [9, 7];
  if (need(right) !== 1 || need(left) !== -1) throw new Error("not one turn each way");
  await d.wait(300);
  await d.clip("control", async () => {
    await d.wait(500);
    await turn(right, 1000);
    await turn(left, 1100);
  });
  const edge = [2, 1, 0];
  for (const i of edge) {
    d.log(`${i}: ${tiles[i]!.sides}, ways ${ways(i).join(", ")}, answer ${solution[i]}`);
    if (ways(i).length !== 1 || ways(i)[0] !== (solution[i]! & 15) || Math.abs(need(i)) !== 1) throw new Error(`${i} has more than one way, or more than one turn`);
  }
  notes.edge = await pageBox(d, edge.map(cell));
  for (const i of edge) notes[`edge.${i}`] = await pageBox(d, [cell(i)]);
  notes.board = await pageBox(d, [cell(0), cell(cols * rows - 1)]);
  await d.clip("edge", async () => {
    await d.wait(400);
    for (const i of edge) await turn(i, i ? 500 : 1000);
  });
}) satisfies GuidePlay;
