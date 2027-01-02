import {
  TF_CW,
  TF_DOWN,
  TF_LEFT,
  TF_RIGHT,
  TF_UP,
  tfPlan,
  type TightFitState,
  type TightFitWall,
} from "../../../src/lib/arcade/tightfit";
import type { Play, Pt } from "../lib";

/** Which way the thumb goes for a turn, page px. */
const WAY: Readonly<Record<number, Pt>> = {
  [TF_LEFT]: [-1, 0],
  [TF_RIGHT]: [1, 0],
  [TF_UP]: [0, -1],
  [TF_DOWN]: [0, 1],
};

/** The fewest turns are the checks' own (tightfit.ts tfPlan); the thumb swipes, taps and holds under the crystal. */
export default (async (d) => {
  const walls = d.puzzle.walls as TightFitWall[];
  const plan = tfPlan(walls);
  const mid: Pt = await d.world(195, 575);
  /** Up and down are swiped beside the crystal, left and right under it: the thumb never covers it. */
  const swipe = async (k: number, ms = 340) => {
    const [x, y] = WAY[k]!;
    const at = y ? await d.world(318, 490) : mid;
    await d.press([at[0] - x * 55, at[1] - y * 50]);
    await d.step(3);
    await d.glide([at[0] + x * 55, at[1] + y * 50], ms);
    await d.release();
  };
  const spin = async (k: number) => {
    await d.press(await d.world(k === TF_CW ? 310 : 80, 560));
    await d.step(6);
    await d.release();
  };
  const turn = (k: number) => (WAY[k] ? swipe(k) : spin(k));
  const charge = async (i: number, after: number) => {
    await d.press(mid);
    await d.skipTo((s: TightFitState) => s.done.length > i, 400);
    await d.step(8);
    await d.release();
    await d.step(after);
  };
  const wall = (i: number) => d.skipTo((s: TightFitState) => s.i === i, 600);

  await d.clip("Swipe: turn it to fit the hole", async () => {
    await d.step(40);
    await turn(plan[0]![0]!);
    await d.skipTo((s: TightFitState) => s.done.length > 0, 400);
    await d.step(16);
  });
  await wall(1);
  await d.step(14);
  await d.clip("Tap a side to spin it", async () => {
    await d.step(34);
    await turn(plan[1]![0]!);
    await d.step(66);
  });
  // Through this one, and the next as soon as it is turned.
  await d.clip("It fits? Hold to charge the wall", async () => {
    await charge(1, 4);
    await wall(2);
    await d.step(34);
    await turn(plan[2]![0]!);
    await d.step(24);
    await charge(2, 8);
  });
  await wall(3);
  await d.step(14);
  // One crystal, two holes.
  await d.clip("Plan for the small hole too", async () => {
    await d.step(10);
    // The second hole's card, over the wall.
    await d.light("ring", [{ box: [143, 90, 104, 112] }], 1700, { pad: 3 });
    await d.step(78);
    await turn(plan[3]![0]!);
    await d.step(30);
    await charge(3, 20);
    await wall(4);
    await d.step(20);
    await turn(plan[4]![0]!);
    await d.step(24);
    await charge(4, 8);
  });
  await wall(5);
  await d.step(14);
  // On purpose: straight at it, not turned.
  await d.clip("The wrong shape costs a shield", async () => {
    await d.step(40);
    await charge(5, 34);
  });
}) satisfies Play;
