import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";
import { orth, sightLine } from "../../../src/lib/duel/lightUp";

/** A wall with no side to spare, then a dark square that only one lamp can light: both worked out on the empty board. */
export default (async (d, notes) => {
  const { solution, walls, wallNumbers, size, height } = d.puzzle as { solution: number[]; walls: number[]; wallNumbers: number[]; size: number; height: number };
  const at = (i: number) => `[data-cell="${i}"]`;
  const wall = new Set(walls);
  const open = (w: number) => orth(w, size, height).filter((c) => !wall.has(c));
  const num = (w: number) => wallNumbers[walls.indexOf(w)];
  const two = 87;
  if (num(two) !== 2 || open(two).length !== 2) throw new Error("the 2 has a side to spare");
  const dark = 60;
  const no = new Set(walls.filter((w) => num(w) === 0).flatMap(open));
  const can = [dark, ...sightLine(dark, size, wall, height)].filter((c, i, all) => all.indexOf(c) === i && !no.has(c));
  d.log(`the 2 at ${two}: ${open(two)}; ${dark} is lit from ${can}`);
  if (can.length !== 1 || !solution.includes(can[0]!)) throw new Error(`${dark} can be lit from ${can}`);
  const only = can[0]!;
  await d.wait(700);
  notes.board = await pageBox(d, [at(0), at(size * height - 1)]);
  // A wall is not a square of its own on the page: its box is worked out from the first square and the last.
  const first = await pageBox(d, [at(0)]);
  const end = await pageBox(d, [at(size * height - 1)]);
  const box = (i: number) => {
    const [r, c] = [Math.floor(i / size), i % size];
    return [first[0] + ((end[0] - first[0]) * c) / (size - 1), first[1] + ((end[1] - first[1]) * r) / (height - 1), first[2], first[3]].map((v) => Math.round(v * 10) / 10);
  };
  notes.two = box(two);
  notes.sides = await pageBox(d, open(two).map(at));
  notes.dark = await pageBox(d, [at(dark)]);
  notes.only = await pageBox(d, [at(only)]);
  // The 0s that shut out the dark square itself and the one other square that sees it.
  const shut = sightLine(dark, size, wall, height).filter((c) => no.has(c));
  const zeros = walls.filter((w) => num(w) === 0 && open(w).some((c) => shut.includes(c)));
  d.log(`shut: ${shut}; by ${zeros}`);
  for (const [i, z] of zeros.entries()) notes[`zero.${i}`] = box(z);
  await d.clip("two", async () => {
    await d.wait(400);
    for (const c of open(two)) await d.tap(at(c), { after: 650 });
    await d.wait(700);
  });
  await d.clip("only", async () => {
    await d.wait(400);
    await d.tap(at(only), { after: 1500 });
  });
  const last = 3;
  for (const lamp of solution) {
    const c = lamp % 1000;
    if ([...open(two), only, last].includes(c)) continue;
    for (let i = 0; i < Math.max(1, Math.floor(lamp / 1000)); i++) await d.tap(at(c), { hold: 20, after: 40 });
  }
  await d.wait(800);
  await d.clip("goal", async () => {
    await d.wait(500);
    await d.tap(at(last), { after: 2600 });
  });
}) satisfies GuidePlay;
