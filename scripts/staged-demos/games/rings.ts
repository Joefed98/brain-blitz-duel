import type { Play } from "../lib";

/** The example's six turns are red right three times, orange (the small ring in the middle) left twice and blue right. */
export default (async (d) => {
  const ring = (i: number) => `[data-rg-ring="${i}"]`;
  const left = `[data-tt-turn] button[aria-label="Turn left"]`;
  const right = `[data-tt-turn] button[aria-label="Turn right"]`;
  /** Holds a turn button long enough to read where the jewels would land, then lets go over it. */
  const turn = (button: string, hold: number, after: number) => d.tap(button, { hold, after });
  await d.clip("Tap a ring", async () => {
    await d.wait(700);
    await d.tap(ring(2), { hold: 110, after: 1300 });
  });
  await d.clip("Hold an arrow to see the turn", async () => {
    await d.wait(400);
    await d.press(right);
    await d.wait(2300);
  });
  await d.clip("Let go to turn it", async () => {
    await d.wait(300);
    await d.release();
    await d.wait(1500);
  });
  await d.clip("Slide off to change your mind", async () => {
    await d.tap(ring(0), { hold: 110, after: 600 });
    await d.press(left);
    await d.wait(1300);
    const b = (await d.page.locator(`[data-game-region] ${left}`).boundingBox())!;
    await d.glide([b.x + b.width / 2, b.y + b.height / 2 + 90], 450);
    await d.wait(500);
    await d.release();
    await d.wait(500);
  });
  await d.clip("Small rings turn twice as far", async () => {
    await d.wait(300);
    await turn(left, 1700, 1400);
  });
  await turn(left, 60, 900);
  await d.tap(ring(2), { hold: 40, after: 200 });
  await turn(right, 60, 900);
  await d.clip("Gold means it lands on its mark", async () => {
    await d.tap(ring(2), { hold: 110, after: 400 });
    await turn(right, 1100, 900);
    await d.tap(ring(1), { hold: 110, after: 400 });
    await turn(right, 1700, 2600);
  });
}) satisfies Play;
