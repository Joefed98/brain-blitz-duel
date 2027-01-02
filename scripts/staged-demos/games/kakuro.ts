import type { Play } from "../lib";

export default (async (d) => {
  /** The keys in their order: 1 to 5, notes, 6 to 9, clear. */
  const pad = (i: number) => d.page.locator("[data-game-region] [data-game-controls=\"numbers\"] button").nth(i);
  const key = (digit: number) => pad(digit <= 5 ? digit - 1 : digit);
  const cell = (i: number) => `[data-kakuro-cell="${i}"]`;
  await d.wait(500);
  await d.clip("Tap a square, then a number", async () => {
    await d.wait(700);
    await d.tap(cell(26), { after: 700 });
    await d.tap(key(7), { after: 900 });
    await d.tap(key(1), { after: 1300 });
  });
  await d.clip("Tap a clue to see its sets", async () => {
    await d.wait(500);
    await d.tap('[data-kakuro-run]:text-is("14")', { after: 500 });
    await d.light("pulse", ["[data-kakuro-sets]"], 2000, { pad: 2 });
    await d.wait(2500);
  });
  await d.clip("Gold count: how many are left", async () => {
    await d.wait(400);
    await d.tap(cell(15), { after: 700 });
    await d.tap(key(3), { after: 1500 });
    await d.tap(key(5), { after: 1500 });
  });
  await d.open();
  await d.wait(500);
  await d.clip("Pink means it can’t work", async () => {
    await d.wait(400);
    await d.tap(cell(26), { after: 600 });
    await d.tap(key(9), { after: 1500 });
    await d.tap(cell(26), { after: 500 });
    await d.tap(pad(10), { after: 900 });
  });
  await d.clip("Pencil in a guess for free", async () => {
    await d.wait(200);
    await d.tap(pad(5), { after: 700 });
    await d.tap(key(1), { after: 600 });
    await d.tap(key(7), { after: 1300 });
  });
}) satisfies Play;
