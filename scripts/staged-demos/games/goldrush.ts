import type { Goldrush2State } from "../../../src/lib/arcade/goldrush2";
import type { Play } from "../lib";

const W = 13;
const DX = { up: 0, right: 1, down: 0, left: -1 } as const;
const DY = { up: -1, right: 0, down: 1, left: 0 } as const;
type Way = keyof typeof DX;
/** Where the thumb flicks from: low on the mine, clear of the digger and of TNT. */
const FROM: readonly [number, number] = [170, 440];

export default (async (d) => {
  const state = () => d.state<Goldrush2State>();
  /** A flick that way, the finger kept down until the digger sets off for `row`, `col`; `slow` shows the flick. */
  const dig = async (way: Way, row: number, col: number, slow = false) => {
    const steps = slow ? 6 : 2;
    await d.press(await d.world(...FROM));
    await d.step(slow ? 4 : 1);
    for (let k = 1; k <= steps; k++) {
      await d.move(await d.world(FROM[0] + (DX[way] * 62 * k) / steps, FROM[1] + (DY[way] * 62 * k) / steps));
      await d.step();
    }
    await d.skipTo((s) => s.at === row * W + col, 400);
    await d.release();
    await d.step(2);
  };
  const check = async (what: string, ok: (s: Goldrush2State) => boolean) => {
    const s = await state();
    d.log(what, `tick ${s.tick} at ${Math.floor(s.at / W)},${s.at % W} load ${s.load} banked ${s.banked} tnt ${s.tnt} hull ${s.hull} lost ${s.lost}`);
    if (!ok(s)) throw new Error(`off the plan: ${what}`);
  };

  await d.clip("Flick and hold to dig", async () => {
    await d.step(30);
    await dig("down", 8, 6, true);
    await d.step(10);
    await dig("right", 8, 11, true);
    await d.step(20);
  });
  await d.clip("Gems score at the depot", async () => {
    await d.step(6);
    await dig("right", 8, 12, true);
    await dig("down", 9, 12, true);
    await check("a gem aboard", (s) => s.load === 2);
    await d.step(30);
    await dig("up", 8, 12, true);
    await dig("left", 8, 6, true);
    await dig("up", 0, 6, true);
    await d.step(70);
  });
  await check("banked", (s) => s.banked === 2);
  // Down to the rock on row 12.
  await dig("down", 8, 6);
  await dig("right", 8, 8);
  await dig("down", 12, 8);
  await dig("right", 12, 9);
  await d.step(10);
  await d.clip("Tap TNT, then move away", async () => {
    await d.step(26);
    await d.press(`button[aria-label^="TNT"]`);
    await d.step(9);
    await d.release();
    await d.step(20);
    await dig("left", 12, 8, true);
    await dig("up", 8, 8, true);
    await d.skipTo((s) => s.blasts > 0, 240);
    await d.step(62);
  });
  await check("the rock is gone", (s) => s.hull === 2 && s.grid[12 * W + 10] === 0);
  // Up, and along under the rock on row 5.
  await dig("left", 8, 6);
  await dig("up", 6, 6);
  await dig("left", 6, 4);
  await d.step(10);
  await d.clip("A shaking rock will fall", async () => {
    await d.step(14);
    await dig("left", 6, 3, true);
    await dig("down", 7, 3, true);
    await dig("right", 7, 5, true);
    await d.step(110);
  });
  await check("clear of it", (s) => s.lost === 0 && s.grid[5 * W + 3] !== 2);
}) satisfies Play;
