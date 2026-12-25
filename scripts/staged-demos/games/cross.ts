import type { CrossState } from "../../../src/lib/arcade/cross";
import type { Play } from "../lib";

const UP = 0;
const RIGHT = 3;
/** The tick each swipe is let go on, planned in the sim on the example's first two trips (ships and rockets are fixed by the seed). */
const TRIP: [tick: number, way: number][] = [
  [74, UP], [108, UP], [190, UP], [224, UP],
  [321, UP],
  [412, UP], [443, UP], [507, UP], [538, UP],
  [566, UP], [594, UP], [622, RIGHT], [651, RIGHT], [686, UP], [714, RIGHT], [743, RIGHT], [772, UP],
  [971, UP], [1002, UP], [1063, UP], [1094, UP],
  [1206, UP],
];

export default (async (d) => {
  let next = 0;
  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const step = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) await d.step(tick - now > 3 ? tick - now - 2 : 0.5);
  };
  /** Swipes with the thumb beside the astronaut's path, as the plan says, up to `until`. */
  const to = async (until: number) => {
    while (next < TRIP.length && TRIP[next]![0] <= until) {
      const [tick, way] = TRIP[next++]!;
      await step(tick - 13);
      const [x, y] = way === UP ? [318, 640] : [262, 610];
      await d.press(await d.world(x, y));
      await d.step(2);
      for (let k = 1; k <= 10; k++) {
        const far = 78 * Math.sin((k / 10) * (Math.PI / 2));
        await d.move(await d.world(way === RIGHT ? x + far : x, way === UP ? y - far : y));
        await d.step();
      }
      await step(tick - 1);
      await d.release();
      await step(tick);
    }
    await step(until);
  };
  const check = async (what: string, ok: (s: CrossState) => boolean) => {
    const s = await d.state<CrossState>();
    d.log(what, `tick ${s.tick} row ${s.lane} col ${s.col} lives ${s.lives} cargo ${s.cargo!.carrying} docked ${s.crossings}`);
    if (!ok(s)) throw new Error(`off the plan: ${what}`);
  };

  await d.clip("Swipe to hop past the rockets", () => to(246));
  await check("the first deck", (s) => s.lane === 4 && s.lives === 3);
  await d.clip("Board a ship to take its cargo", () => to(400));
  await check("cargo", (s) => s.lane === 5 && s.cargo!.carrying >= 0);
  await d.clip("Hop from ship to ship", () => to(552));
  await check("the second deck", (s) => s.lane === 9);
  await d.clip("Dock at the bay with your sign", () => to(836));
  await check("docked", (s) => s.crossings === 1 && s.lives === 3);
  await to(1147);
  await d.clip("Open space costs a life", () => to(1300));
  await check("a life gone", (s) => s.lives === 2);
}) satisfies Play;
