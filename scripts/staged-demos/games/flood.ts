import type { Play } from "../lib";

/** Played at par, with one tap on a locked paint. Row B is the bottom right corner's (a move of 10 and up). */
export default (async (d) => {
  const { solution } = d.puzzle as { solution: number[] };
  const end = solution.length;
  const pot = (move: number) => `[data-front="${Math.floor(move / 10)}"] [data-pot="${move % 10}"]`;
  await d.clip("Tap a colour to spread it", async () => {
    await d.wait(700);
    await d.tap(pot(solution[0]!), { after: 2000 });
  });
  await d.clip("Locked: the other corner has it", async () => {
    await d.wait(600);
    await d.tap(pot(solution[0]! % 10), { after: 1500 });
    await d.tap(pot(solution[1]!), { after: 1500 });
  });
  await d.clip("Touching corners join", async () => {
    await d.wait(300);
    for (const m of solution.slice(2, end - 3)) await d.tap(pot(m), { after: 720 });
    await d.tap(pot(solution[end - 3]!), { after: 1700 });
  });
  await d.clip("Fill it in the fewest moves", async () => {
    await d.wait(500);
    await d.tap(pot(solution[end - 2]!), { after: 1000 });
    await d.tap(pot(solution[end - 1]!), { after: 2600 });
  });
}) satisfies Play;
