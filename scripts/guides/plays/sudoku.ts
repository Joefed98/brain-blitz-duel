import type { GuidePlay } from "../record";
import { pageBox } from "../plays-lib/kit";

/** Every digit shown is forced by the rule its step teaches, worked out here from the cages. */
export default (async (d, notes) => {
  const { solution, givens, cages } = d.puzzle as { solution: number[]; givens: number[]; cages: { cells: number[]; sum: number }[] };
  const cell = (i: number) => `[data-killer-cell="${i}"]`;
  const key = (n: number) => `[data-game-controls="numbers"] button[aria-label^="${n},"]`;
  const board = [...givens];
  const put = async (i: number, slow?: [number, number, number, number]) => {
    const [hold, between, , after] = slow ?? [20, 20, 20, 20];
    await d.tap(cell(i), { ...(slow ? {} : { hold }), after: between });
    await d.tap(key(solution[i]!), { ...(slow ? {} : { hold }), after });
    board[i] = solution[i]!;
  };
  const want = (what: string, ok: boolean) => {
    if (!ok) throw new Error(what);
  };
  const cageOf = (i: number) => cages.find((c) => c.cells.includes(i))!;
  const leftIn = (i: number) => cageOf(i).sum - cageOf(i).cells.reduce((s, q) => s + board[q]!, 0);
  await d.wait(500);
  // The cage of 12 shows all but one of its digits.
  const last = 34;
  want("34 is not the last of its cage", cageOf(last).cells.every((q) => q === last || board[q]) && !board[last] && leftIn(last) === solution[last]);
  await d.clip("control", async () => {
    await d.wait(400);
    await put(last, [0, 700, 0, 1300]);
  });
  // 3 in two squares; the 2 at the end of the row sends the 1 there.
  want("not a cage of 3", cageOf(6).sum === 3 && cageOf(6).cells.join() === "0,6" && board[11] === 2 && !board[0] && !board[6] && solution[6] === 1);
  notes.three = await pageBox(d, [cell(0), cell(6)]);
  notes.two = await pageBox(d, [cell(11)], -6);
  await d.clip("three", async () => {
    await d.wait(400);
    await put(6, [0, 450, 0, 500]);
    await put(0, [0, 450, 0, 900]);
  });
  // The second column holds the cages of 9 and 4 whole, a 6 the deal shows and one more square. Neither cage is filled in
  // yet, and the square's own cage leaves it two digits: only the sum says which.
  const column = [1, 7, 13, 19, 25, 31];
  const whole = cages.filter((c) => c.cells.every((q) => column.includes(q)));
  const over = column.filter((q) => !board[q] && !whole.some((c) => c.cells.includes(q)));
  const known = column.filter((q) => board[q]);
  const taken = [...whole.map((c) => c.sum), ...known.map((q) => board[q]!)].reduce((a, b) => a + b, 0);
  want("the cages' squares are filled", whole.every((c) => c.cells.every((q) => !board[q])));
  want("the column has more than one square left", over.length === 1 && 21 - taken === solution[over[0]!]);
  want("not 9, 6 and 4", whole.map((c) => c.sum).join() === "9,4" && known.join() === "13" && board[13] === 6 && solution[over[0]!] === 2);
  d.log(`column: cages ${whole.map((c) => c.sum).join(" + ")} and ${known.map((q) => board[q]).join(" + ")}, ${over[0]} is ${solution[over[0]!]}`);
  notes.column = await pageBox(d, [cell(1), cell(31)]);
  notes.nine = await pageBox(d, [cell(1), cell(7)], -4);
  notes.six = await pageBox(d, [cell(13)], -4);
  notes.four = await pageBox(d, [cell(19), cell(25)], -4);
  notes.left = await pageBox(d, [cell(over[0]!)]);
  await d.clip("column", async () => {
    await d.wait(400);
    await put(over[0]!, [0, 500, 0, 1300]);
  });
  for (let i = 0; i < 36; i++) if (!board[i]) await put(i);
  await d.wait(600);
}) satisfies GuidePlay;
