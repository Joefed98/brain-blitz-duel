import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** The digits in short supply: with no 4 on the board an 11 and a 13 in four each have one set, both with the only 3, so it is where they cross. */
export default (async (d, notes) => {
  const { solution, white, supply } = d.puzzle as { solution: number[]; white: number[]; supply: { digit: number; copies: number }[] };
  /** The keys in their order: 1 to 5, notes, 6 to 9, clear. */
  const key = (digit: number) => d.page.locator('[data-game-region] [data-game-controls="numbers"] button').nth(digit <= 5 ? digit - 1 : digit);
  const cell = (i: number) => `[data-kakuro-cell="${i}"]`;
  const left = new Map(supply.map((s) => [s.digit, s.copies]));
  /** Every set of that many different digits that makes the sum. */
  const sets = (sum: number, n: number, out: number[], from = 1): number[][] =>
    n === 0 ? (sum === 0 ? [[]] : []) : [1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((a) => (a < from || a > sum || out.includes(a) ? [] : sets(sum - a, n - 1, out, a + 1).map((rest) => [a, ...rest])));
  const none = [...left].flatMap(([n, c]) => (c === 0 ? [n] : []));
  const once = [...left].flatMap(([n, c]) => (c === 1 ? [n] : []));
  const [across, down] = [[14, 15, 16, 17], [9, 15, 21, 27]];
  const sum = (cells: number[]) => cells.reduce((t, c) => t + solution[c]!, 0);
  if (sum(across) !== 11 || sum(down) !== 13) throw new Error("not those runs");
  const [a, b] = [sets(11, 4, none), sets(13, 4, none)];
  const meet = across.filter((c) => down.includes(c));
  d.log(`none ${none}, once ${once}; 11: ${JSON.stringify(a)}; 13: ${JSON.stringify(b)} (with every digit ${JSON.stringify(sets(13, 4, []))}); they cross at ${meet}`);
  const rare = once[0]!;
  if (none.length !== 1 || once.length !== 1 || a.length !== 1 || b.length !== 1 || !a[0]!.includes(rare) || !b[0]!.includes(rare) || meet.length !== 1 || solution[meet[0]!] !== rare) throw new Error("the supply does not settle it");
  const cross = meet[0]!;
  const put = async (i: number, after = 420) => {
    await d.tap(cell(i), { after: 280 });
    await d.tap(key(solution[i]!), { after });
  };
  await d.wait(600);
  // Each run with its clue.
  notes.across = await pageBox(d, [...across.map(cell), '[data-kakuro-run]:text-is("11")']);
  notes.down = await pageBox(d, [...down.map(cell), '[data-kakuro-run].nkk-down:text-is("13")']);
  notes.cross = await pageBox(d, [cell(cross)]);
  notes.none = await pageBox(d, [key(none[0]!)]);
  notes.once = await pageBox(d, [key(once[0]!)]);
  notes.grid = await pageBox(d, white.map(cell));
  await d.clip("enter", async () => {
    await d.wait(400);
    await d.tap(cell(26), { after: 600 });
    await d.tap(key(7), { after: 700 });
    await d.tap(key(1), { after: 1000 });
  });
  if (solution[26] !== 7 || solution[27] !== 1) throw new Error("not those digits");
  await d.clip("sets", async () => {
    await d.wait(300);
    await d.tap('[data-kakuro-run].nkk-down:text-is("13")', { after: 2600 });
    notes.sets = await pageBox(d, ["[data-kakuro-sets]"], 2);
  });
  await d.clip("supply", async () => {
    await d.wait(300);
    await d.tap(cell(cross), { after: 600 });
    await d.tap(key(rare), { after: 2000 });
  });
  for (const i of white) if (![26, 27, cross, 21, 22].includes(i)) await put(i, 40);
  await d.wait(600);
  await d.clip("goal", async () => {
    await d.wait(400);
    await d.tap(cell(21), { after: 450 });
    await d.tap(key(solution[21]!), { after: 650 });
    await d.tap(key(solution[22]!), { after: 2200 });
  });
}) satisfies GuidePlay;
