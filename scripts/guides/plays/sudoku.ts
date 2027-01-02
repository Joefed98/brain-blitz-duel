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
  // The right side's cage of 6, and the cage of 15 but for its last square.
  for (const i of [23, 29, 35, 33]) await put(i);
  await d.wait(500);
  const last = 34;
  want("34 is not the last of its cage", cageOf(last).cells.every((q) => q === last || board[q]) && leftIn(last) === solution[last]);
  notes.fifteen = await pageBox(d, [cell(27), cell(last)]);
  await d.clip("control", async () => {
    await d.wait(400);
    await put(last, [0, 700, 0, 1300]);
  });
  // 3 in two squares; the 1 at the end of the row sends the 2 there.
  want("not a cage of 3", cageOf(22).sum === 3 && cageOf(22).cells.join() === "22,28" && board[23] === 1 && solution[22] === 2);
  notes.three = await pageBox(d, [cell(22), cell(28)]);
  notes.one = await pageBox(d, [cell(23)], -6);
  await d.clip("three", async () => {
    await d.wait(400);
    await put(22, [0, 450, 0, 500]);
    await put(28, [0, 450, 0, 900]);
  });
  // The top left box holds the cages of 8 and 7 whole and one more square.
  const box = [0, 1, 2, 6, 7, 8];
  const whole = cages.filter((c) => c.cells.every((q) => box.includes(q)));
  const over = box.filter((q) => !whole.some((c) => c.cells.includes(q)));
  want("the box has more than one square left", over.length === 1 && 21 - whole.reduce((s, c) => s + c.sum, 0) === solution[over[0]!]);
  d.log(`box: cages ${whole.map((c) => c.sum).join(" + ")}, ${over[0]} is ${solution[over[0]!]}`);
  notes.box = await pageBox(d, [cell(0), cell(8)]);
  notes.eightA = await pageBox(d, [cell(0), cell(1)], -4);
  notes.eightB = await pageBox(d, [cell(7)], -4);
  notes.seven = await pageBox(d, [cell(2), cell(8)], -4);
  notes.left = await pageBox(d, [cell(over[0]!)]);
  await d.clip("box", async () => {
    await d.wait(400);
    await put(over[0]!, [0, 500, 0, 1300]);
  });
  for (let i = 0; i < 36; i++) if (!board[i]) await put(i);
  await d.wait(600);
}) satisfies GuidePlay;
