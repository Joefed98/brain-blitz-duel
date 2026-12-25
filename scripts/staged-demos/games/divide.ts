import type { DivideState } from "../../../src/lib/arcade/divide";
import type { Play, Pt } from "../lib";

/**
 * The example's own deal, its loops worked out ahead with the sim (the red sparks go by the clock): the tick each heading is
 * wanted on, 1 up, 2 right, 3 down, 4 left, 5 a tap to stop.
 */
const TURNS: [tick: number, way: number][] = [
  // A loop up, left and down.
  [85, 1], [125, 4], [143, 3],
  // Round a gold coin and home on the right.
  [253, 1], [269, 4], [287, 1], [341, 2],
  // Two deep loops, one after the other.
  [805, 1], [823, 4], [863, 1], [911, 2], [969, 1], [987, 4], [1009, 1], [1057, 2],
  // Unseen: down to the left arm of the land.
  [1129, 3], [1219, 4], [1259, 5],
  // Out in front of a red spark.
  [1300, 4], [1336, 3], [1372, 2],
];
const BY: Pt[] = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 0]];

export default (async (d) => {
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const mid: Pt = [box.x + box.width * 0.62, box.y + box.height * 0.8];
  const till = async (t: number) => {
    const n = t - 3 - (await d.tick());
    if (n > 0) await d.step(n);
    while ((await d.tick()) < t) await d.step();
  };
  /** Makes every turn up to tick `until`: a short flick of the thumb, its trail along the way it steers. */
  const steer = async (until: number) => {
    for (const [t, way] of TURNS) {
      if (t > until || t <= (await d.tick())) continue;
      const by = BY[way]!;
      if (way === 5) {
        await till(t - 2);
        await d.tap(mid, { hold: 20, after: 0 });
        continue;
      }
      // At rest the flick sets off at once; on the move it is held for the next cell's middle.
      const rest = (await d.state<DivideState>()).dir === 0;
      await till(t - (rest ? 5 : 7));
      const at = (px: number): Pt => [mid[0] + by[0] * (px - 45), mid[1] + by[1] * (px - 45)];
      await d.press(at(0));
      for (const px of [3, 7, 11]) {
        await d.step();
        await d.move(at(px));
      }
      await till(t - (rest ? 1 : 3));
      for (const px of [36, 58, 74, 84, 90]) {
        await d.move(at(px));
        await d.step();
      }
      await d.release();
    }
    await till(until);
  };
  await till(52);
  await d.clip("Swipe out, then loop back", () => steer(236));
  await d.clip("Loop round the gold coins", () => steer(490));
  await till(786);
  await d.clip("Two deep loops in 6 seconds", () => steer(1126));
  await steer(1282);
  await d.clip("Red on your wire: lose a life", () => steer(1466));
}) satisfies Play;
