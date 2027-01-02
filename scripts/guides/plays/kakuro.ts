import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** The digits in short supply: with no 5 on the board a 14 in two has one set, which takes the only 8, so a 15 in two has one set too. */
export default (async (d, notes) => {
  const { solution, white, supply } = d.puzzle as { solution: number[]; white: number[]; supply: { digit: number; copies: number }[] };
  /** The keys in their order: 1 to 5, notes, 6 to 9, clear. */
  const key = (digit: number) => d.page.locator('[data-game-region] [data-game-controls="numbers"] button').nth(digit <= 5 ? digit - 1 : digit);
  const cell = (i: number) => `[data-kakuro-cell="${i}"]`;
  const left = new Map(supply.map((s) => [s.digit, s.copies]));
  const sets = (sum: number, out: number[]) => [1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((a) => (sum - a > a && sum - a < 10 && !out.includes(a) && !out.includes(sum - a) ? [[a, sum - a]] : []));
  const none = [...left].flatMap(([n, c]) => (c === 0 ? [n] : []));
  const once = [...left].flatMap(([n, c]) => (c === 1 ? [n] : []));
  const [a, b] = [sets(14, none), sets(15, [...none, ...once])];
  d.log(`none ${none}, once ${once}; 14: ${JSON.stringify(a)}; 15 then: ${JSON.stringify(b)}`);
  if (a.length !== 1 || !once.some((n) => a[0]!.includes(n)) || b.length !== 1) throw new Error("the supply does not settle them");
  const [four, five] = [[28, 29], [25, 26]];
  const sum = (cells: number[]) => cells.reduce((t, c) => t + solution[c]!, 0);
  if (sum(four) !== 14 || sum(five) !== 15) throw new Error("not those runs");
  const put = async (i: number, after = 420) => {
    await d.tap(cell(i), { after: 280 });
    await d.tap(key(solution[i]!), { after });
  };
  await d.wait(600);
  notes.four = await pageBox(d, four.map(cell));
  notes.fifteen = await pageBox(d, five.map(cell));
  notes.none = await pageBox(d, [key(none[0]!)]);
  notes.once = await pageBox(d, [key(once[0]!)]);
  notes.grid = await pageBox(d, white.map(cell));
  await d.clip("enter", async () => {
    await d.wait(400);
    await d.tap(cell(9), { after: 600 });
    await d.tap(key(1), { after: 700 });
    await d.tap(key(9), { after: 1000 });
  });
  await d.clip("sets", async () => {
    await d.wait(300);
    await d.tap('[data-kakuro-run]:text-is("14")', { after: 2600 });
    notes.sets = await pageBox(d, ["[data-kakuro-sets]"], 2);
  });
  await d.clip("supply", async () => {
    await d.wait(300);
    await d.tap(cell(28), { after: 350 });
    await d.tap(key(8), { after: 450 });
    await d.tap(key(6), { after: 700 });
    await d.tap(cell(25), { after: 350 });
    await d.tap(key(6), { after: 450 });
    await d.tap(key(9), { after: 1100 });
  });
  if (solution[28] !== 8 || solution[25] !== 6) throw new Error("not those digits");
  for (const i of white) if (![9, 10, 28, 29, 25, 26, 34, 35].includes(i)) await put(i, 40);
  await d.wait(600);
  await d.clip("goal", async () => {
    await d.wait(400);
    await d.tap(cell(34), { after: 450 });
    await d.tap(key(solution[34]!), { after: 650 });
    await d.tap(key(solution[35]!), { after: 2200 });
  });
}) satisfies GuidePlay;
