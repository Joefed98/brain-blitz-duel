import type { Play } from "../lib";

export default (async (d) => {
  const { solution } = d.puzzle as { solution: number[] };
  const at = (i: number) => `[data-tent-cell="${i}"]`;
  const [a, b, last, gate] = [18, 21, 45, 69];
  await d.clip("One tent beside each tree", async () => {
    await d.wait(700);
    await d.tap(at(a), { after: 1200 });
    await d.tap(at(b), { after: 1700 });
  });
  await d.clip("Tents never touch", async () => {
    await d.wait(500);
    await d.tap(at(12), { after: 1700 });
    await d.tap(at(12), { after: 1200 });
  });
  // A tent right at the gate shuts every other one in.
  await d.clip("Keep a way to the gate open", async () => {
    await d.wait(700);
    await d.tap(at(gate), { after: 2300 });
    await d.tap(at(gate), { after: 1700 });
  });
  for (const t of solution) if (![a, b, last].includes(t)) await d.tap(at(t), { hold: 20, after: 40 });
  await d.wait(1100);
  await d.clip("Every tent lit and every count met", async () => {
    await d.wait(800);
    await d.tap(at(last), { after: 3300 });
  });
}) satisfies Play;
