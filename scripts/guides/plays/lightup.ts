import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";
import { orth, sightLine } from "../../../src/lib/duel/lightUp";

/** A wall with no side to spare, then a dark square that only one lamp can light: both worked out on the board as it stands. */
export default (async (d, notes) => {
  const { solution, walls, wallNumbers, size, height } = d.puzzle as { solution: number[]; walls: number[]; wallNumbers: number[]; size: number; height: number };
  const at = (i: number) => `[data-cell="${i}"]`;
  const wall = new Set(walls);
  const open = (w: number) => orth(w, size, height).filter((c) => !wall.has(c));
  const num = (w: number) => wallNumbers[walls.indexOf(w)];
  const two = 25;
  if (num(two) !== 2 || open(two).length !== 2) throw new Error("the 2 has a side to spare");
  const dark = 43;
  const no = new Set(walls.filter((w) => num(w) === 0).flatMap(open));
  // The 2's lamps are down by then: a lamp on a square they light would meet them.
  const lit = new Set(open(two).flatMap((c) => [c, ...sightLine(c, size, wall, height)]));
  if (lit.has(dark) || open(two).some((c) => !solution.includes(c))) throw new Error(`${dark} is lit already`);
  const can = [dark, ...sightLine(dark, size, wall, height)].filter((c, i, all) => all.indexOf(c) === i && !no.has(c) && !lit.has(c));
  d.log(`the 2 at ${two}: ${open(two)}; ${dark} is lit from ${can}`);
  if (can.length !== 1 || !solution.includes(can[0]!)) throw new Error(`${dark} can be lit from ${can}`);
  const only = can[0]!;
  await d.wait(700);
  // A wall is not a square of its own on the page: its box is worked out from the first open square and the last.
  const squares = Array.from({ length: size * height }, (_, i) => i).filter((i) => !wall.has(i));
  const [i0, i1] = [squares[0]!, squares.at(-1)!];
  const [first, end] = [await pageBox(d, [at(i0)]), await pageBox(d, [at(i1)])];
  const [r0, c0, r1, c1] = [Math.floor(i0 / size), i0 % size, Math.floor(i1 / size), i1 % size];
  if (r0 === r1 || c0 === c1) throw new Error("no two open squares to measure by");
  const [wide, high] = [(end[0] - first[0]) / (c1 - c0), (end[1] - first[1]) / (r1 - r0)];
  const box = (i: number) => [first[0] + wide * ((i % size) - c0), first[1] + high * (Math.floor(i / size) - r0), first[2], first[3]].map((v) => Math.round(v * 10) / 10);
  const [left, top] = box(0) as [number, number];
  const [x, y, w, h] = box(size * height - 1) as [number, number, number, number];
  notes.board = [left, top, x + w - left, y + h - top].map((v) => Math.round(v * 10) / 10);
  notes.two = box(two);
  notes.sides = await pageBox(d, open(two).map(at));
  notes.dark = await pageBox(d, [at(dark)]);
  notes.only = await pageBox(d, [at(only)]);
  // The 0s that shut out the dark square itself and the others that see it, and the one the lamps light.
  const shut = [dark, ...sightLine(dark, size, wall, height)].filter((c) => no.has(c));
  const seen = sightLine(dark, size, wall, height).filter((c) => !no.has(c) && lit.has(c));
  if (seen.length !== 1) throw new Error(`lit already: ${seen}`);
  notes.seen = await pageBox(d, seen.map(at));
  const zeros = walls.filter((w) => num(w) === 0 && open(w).some((c) => shut.includes(c)));
  d.log(`shut: ${shut}; by ${zeros}; lit already: ${seen}`);
  for (const [i, z] of zeros.entries()) notes[`zero.${i}`] = box(z);
  // Under both, clear of the 0 below the dark square.
  notes.under = [notes.only![0]!, notes.dark![1]! + high, notes.dark![0]! + notes.dark![2]! - notes.only![0]!, high].map((v) => Math.round(v * 10) / 10);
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
