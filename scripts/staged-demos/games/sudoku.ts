import type { Play } from "../lib";

export default (async (d) => {
  const { solution, givens } = d.puzzle as { solution: number[]; givens: number[] };
  const cell = (i: number) => `[data-killer-cell="${i}"]`;
  const key = (n: number) => `[data-game-controls="numbers"] button[aria-label^="${n},"]`;
  const put = async (i: number, n: number, after = 650) => {
    await d.tap(cell(i), { after: 550 });
    await d.tap(key(n), { after });
  };
  await d.clip("Tap a square, then a number", async () => {
    await d.wait(700);
    await d.tap(cell(4), { after: 800 });
    await d.tap(key(solution[4]!), { after: 1700 });
  });
  await d.clip("3 in two squares is 1 and 2", async () => {
    await d.wait(700);
    await put(9, solution[9]!, 900);
    await put(3, solution[3]!, 1300);
  });
  await d.clip("Once in each row, column and box", async () => {
    await d.wait(600);
    await d.tap(cell(0), { after: 600 });
    await d.tap(key(4), { after: 1500 });
    await d.tap(d.text(/^Clear$/), { after: 900 });
  });
  const last = 35;
  for (let i = 0; i < 36; i++) {
    if (givens[i] || i === last || [3, 4, 9].includes(i)) continue;
    await d.tap(cell(i), { hold: 20, after: 20 });
    await d.tap(key(solution[i]!), { hold: 20, after: 20 });
  }
  await d.wait(700);
  await d.clip("Every cage adds to its sum", async () => {
    await d.wait(700);
    await d.tap(cell(last), { after: 700 });
    await d.tap(key(solution[last]!), { after: 2300 });
  });
}) satisfies Play;
