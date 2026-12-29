import type { CrossState } from "../../../src/lib/arcade/cross";
import { bridgeAt } from "../../../src/lib/arcade/crossCargo";
import type { Play } from "../lib";

const UP = 0;
const LEFT = 2;
const RIGHT = 3;
/**
 * The tick each swipe is let go on, planned in the sim on the example's round (the ships, the rockets and the bays' opening
 * times are fixed by the seed): the ring's bay on its bridge, then a hop into open space and a ride up the cargo ships.
 */
const TRIP: [tick: number, way: number][] = [
  [44, UP], [74, UP], [102, UP], [130, UP], [166, LEFT], [196, LEFT],
  [300, UP], [332, UP], [364, UP], [414, UP],
  [446, UP], [478, UP], [510, UP], [542, UP], [574, UP],
  [700, UP], [730, LEFT], [760, RIGHT], [790, RIGHT], [820, UP], [850, UP], [880, UP], [906, LEFT], [934, LEFT], [962, LEFT],
  [1040, UP],
  [1125, LEFT], [1153, LEFT], [1201, UP], [1231, UP], [1261, UP], [1291, UP], [1321, UP],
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
      const [x, y] = way === UP ? [318, 640] : way === LEFT ? [340, 610] : [262, 610];
      await d.press(await d.world(x, y));
      await d.step(2);
      for (let k = 1; k <= 10; k++) {
        const far = 78 * Math.sin((k / 10) * (Math.PI / 2));
        await d.move(await d.world(way === RIGHT ? x + far : way === LEFT ? x - far : x, way === UP ? y - far : y));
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

  await d.clip("Swipe to hop past the rockets", () => to(146));
  await check("the first deck", (s) => s.lane === 4 && s.lives === 3);
  await d.clip("A bay opens when its bar arrives", async () => {
    // The ring's bay, over its strip, till its bridge lies.
    const [x, y] = await d.world(88, 20);
    const [x2] = await d.world(154, 20);
    await d.light("pulse", [{ box: [x, y, x2 - x, 44] }], 1900, { pad: 3 });
    await to(286);
  });
  await check("the ring's bay is open", (s) => s.lane === 4 && bridgeAt(s.timetable, 0, 4, 0, s.tick) === 1);
  await d.clip("Its bridge is safe all the way", () => to(456));
  await check("the ring's cargo", (s) => s.lane === 9 && s.cargo!.carrying === 1);
  await d.clip("Dock with its cargo in time", () => to(636));
  await check("docked at an open bay", (s) => s.crossings === 1 && s.cargo!.open === 1 && s.lives === 3);
  await to(1012);
  await d.clip("Open space costs a life", () => to(1108));
  await check("a life gone", (s) => s.lives === 2 && s.lane === 4);
  await d.clip("With no bridge, ride the ships", () => to(1370));
  await check("the second deck", (s) => s.lane === 9 && s.lives === 2 && s.cargo!.carrying === 0);
}) satisfies Play;
