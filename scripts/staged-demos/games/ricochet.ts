import type { MoonRaceState } from "../../../src/lib/arcade/moonRace";
import type { Play } from "../lib";

/** The ticks of each tap, planned in the sim on the example's tower: crouched leaps, quick ones, a ride and a kick, second jumps, a blade. */
const TAPS = [168, 221, 268, 298, 324, 367, 449, 498, 537, 553, 595, 617, 658, 674, 715, 802, 843];

export default (async (d) => {
  let next = 0;
  let caught = false;
  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const step = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) {
      // The very first step also catches the round up with the time the take-over took: a small one.
      await d.step(caught && tick - now > 3 ? tick - now - 2 : 0.5);
      caught = true;
    }
  };
  const thumb = await d.world(290, 640);
  const to = async (until: number) => {
    for (; next < TAPS.length && TAPS[next]! <= until; next++) {
      const t = TAPS[next]!;
      await step(t - 1);
      await d.press(thumb);
      await step(t + 3);
      await d.release();
      await step(t + 4);
    }
    await step(until);
  };
  const check = async (what: string, ok: (s: MoonRaceState) => boolean) => {
    const s = await d.state<MoonRaceState>();
    d.log(what, `tick ${s.tick} mode ${s.mode} wall ${s.wall} at ${s.y >> 8} leaps ${s.leaps} second ${s.djs} rides ${s.rides} hits ${s.hits}`);
    if (!ok(s)) throw new Error(`off the plan: ${what}`);
  };

  await d.clip("Wait to crouch, then tap", () => to(202));
  await check("one leap", (s) => s.hits === 0 && s.leaps === 1);
  await d.clip("Tap to leap across", () => to(354));
  await check("quick leaps", (s) => s.hits === 0 && s.leaps === 5);
  await to(356);
  await d.clip("Tap a side to kick off", () => to(490), { place: 4 });
  await check("kicked off the lantern", (s) => s.hits === 0 && s.rides === 1 && s.wall === 1);
  await to(506);
  await d.clip("Tap in the air to jump again", () => to(700), { place: 3 });
  await check("second jumps", (s) => s.hits === 0 && s.djs === 3);
  await to(704);
  await d.clip("A blade knocks you down", () => to(956), { place: 5 });
  await check("down, and climbing again", (s) => s.hits === 1);
}) satisfies Play;
