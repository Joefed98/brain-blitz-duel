import type { Play } from "../lib";

/** The example's four turns are orange left, green left, blue right twice; the small ring's turn is shown, then undone. */
export default (async (d) => {
  const ring = (i: number) => `[data-rg-ring="${i}"]`;
  const left = `[data-tt-turn] button[aria-label="Turn left"]`;
  const right = `[data-tt-turn] button[aria-label="Turn right"]`;
  await d.clip("Tap a ring, then a turn button", async () => {
    await d.wait(800);
    await d.tap(ring(0), { hold: 110, after: 1900 });
  });
  await d.clip("Blue rings turn the other way", async () => {
    await d.wait(700);
    await d.tap(left, { hold: 110, after: 2300 });
  });
  await d.clip("Small rings turn twice as far", async () => {
    await d.wait(400);
    await d.tap(ring(2), { hold: 110, after: 1100 });
    await d.tap(right, { hold: 110, after: 2100 });
  });
  await d.tap(`button[aria-label="Undo"]`, { after: 900 });
  await d.tap(ring(3), { after: 500 });
  await d.tap(left, { after: 1200 });
  await d.clip("Every jewel to its own mark", async () => {
    await d.wait(700);
    await d.tap(ring(1), { hold: 110, after: 900 });
    await d.tap(right, { hold: 110, after: 1300 });
    await d.tap(right, { hold: 110, after: 2700 });
  });
}) satisfies Play;
