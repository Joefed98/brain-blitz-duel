import type { SvState } from "../../../src/lib/arcade/swerve2";
import { SV_DRAG_GAIN } from "../../../src/lib/arcade/swerveLayout";
import type { Driver, Play, Pt } from "../lib";

/**
 * The line the field is laid out round (scripts/swerve2-oracle.ts), a waypoint a second, flown with one thumb: it drags,
 * lifts, then holds the red button. The deal is the example's, so the ticks are its own.
 */
const FIRE = "[data-swerve-fire]";
const LANCE = "[data-swerve-lance]";

const till = async (d: Driver, t: number) => {
  while ((await d.tick()) < t) await d.step(Math.max(1, t - 1 - (await d.tick())));
};
/** Drags until the ship is steered to (a, b): it moves the way the thumb moves, from wherever the thumb lands. */
async function steer(d: Driver, a: number, b: number, from: Pt = [130, 610], step = 4.5): Promise<void> {
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const s = await d.state<SvState>();
  const by: Pt = [(a - s.tx) / SV_DRAG_GAIN, (s.ty - b) / SV_DRAG_GAIN];
  const n = Math.max(3, Math.round(Math.hypot(...by) / step));
  const at: Pt = [box.x + from[0], box.y + from[1]];
  await d.press(at);
  await d.step(3);
  for (let i = 1; i <= n; i++) {
    await d.move([at[0] + (by[0] * i) / n, at[1] + (by[1] * i) / n]);
    await d.step();
  }
  await d.step(4);
  await d.release();
  await d.step(1);
}
async function fire(d: Driver, at: number, ticks: number): Promise<void> {
  await till(d, at);
  await d.press(FIRE);
  await d.step(ticks);
  await d.release();
  await d.step(1);
}

export default (async (d) => {
  await till(d, 34);
  await d.clip("Drag to steer, hold red to fire", async () => {
    await till(d, 58);
    await steer(d, -40, 10, [190, 600], 3);
    await till(d, 98);
    await steer(d, 60, 23, [130, 610], 3);
    await fire(d, 164, 30);
    await till(d, 213);
  }, { place: 1 });
  await d.step(); // so that this and the next can be shown apart
  await d.clip("Close passes charge the Lance", async () => {
    await steer(d, 31, 21, [170, 610], 3);
    await till(d, 262);
    await steer(d, 15, 8, [180, 600], 3);
    await fire(d, 281, 14);
    await till(d, 302);
    await steer(d, 31, 18, [140, 610], 2.4);
    await till(d, 402);
  }, { place: 3 });
  // Unseen: past the orange rock, and the fourth close pass.
  await till(d, 418);
  await steer(d, 47, 20, [130, 610], 5);
  await fire(d, 435, 6);
  await till(d, 444);
  await steer(d, 31, 31, [160, 600], 2.6);
  await till(d, 519);
  await steer(d, 25, 36);
  await fire(d, 532, 14);
  await till(d, 577);
  // The fifth close pass fills the ring half a second in; the wall for the Lance is a second behind it.
  await d.clip("Full ring? Tap blue", async () => {
    await steer(d, 34, 29);
    await till(d, 626);
    await steer(d, 11, 13, [160, 600], 3);
    await till(d, 652);
    await d.tap(LANCE, { hold: 120, after: 0 });
    await till(d, 698);
    await steer(d, 1, 4);
    await till(d, 757);
  }, { place: 4 });
  await fire(d, 761, 6);
  await till(d, 820);
  await steer(d, 8, 15);
  await till(d, 853);
  await d.clip("Fly through the shards", async () => {
    await till(d, 868);
    await steer(d, -21, 12, [170, 600], 5);
    await fire(d, 887, 6);
    await till(d, 940);
    await steer(d, -37, 16);
    await till(d, 1000);
    await steer(d, -24, 19);
    await till(d, 1032);
  }, { place: 2 });
  await fire(d, 1034, 6);
  await till(d, 1060);
  await steer(d, -22, 16);
  await till(d, 1078);
  await d.clip("Touch a rock, lose a shield", async () => {
    await till(d, 1120);
    await steer(d, 5, 19, [130, 600], 2);
    await till(d, 1180);
    await steer(d, -12, 14, [170, 600], 2.6);
    await till(d, 1254); // before the next wall
  }, { place: 5 });
}) satisfies Play;
