import type { Play } from "../lib";

export default (async (d) => {
  const { solution } = d.puzzle as { solution: number[] };
  const at = (i: number) => `[data-cell="${i}"]`;
  await d.clip("A lamp lights its row and column", async () => {
    await d.wait(700);
    await d.tap(at(41), { after: 2300 });
  });
  await d.clip("A wall counts its lamps", async () => {
    await d.wait(500);
    await d.tap(at(10), { after: 2300 });
  });
  await d.clip("Lamps must not see each other", async () => {
    await d.wait(600);
    await d.tap(at(44), { after: 2000 });
    await d.tap(at(44), { after: 1700 });
  });
  // The rest, a corner lamp (its square + 1000 for each tap) turned as it has to be.
  const corner = 11;
  for (const lamp of solution) {
    const cell = lamp % 1000;
    if ([41, 10, corner].includes(cell)) continue;
    for (let i = 0; i < Math.max(1, Math.floor(lamp / 1000)); i++) await d.tap(at(cell), { hold: 20, after: 40 });
  }
  await d.wait(700);
  await d.clip("Gold corners: tap to turn", async () => {
    await d.wait(900);
    await d.tap(at(corner), { after: 1000 });
    await d.tap(at(corner), { after: 1000 });
    await d.tap(at(corner), { after: 2700 });
  });
}) satisfies Play;
