import type { SwingRaceState } from "../../../src/lib/arcade/swingRace";
import type { Play } from "../lib";

/**
 * Planned in the sim on the example's course with the race's own planner (scripts/swing-race-oracle.ts swingOptions):
 * [press, let go] on rings 0, 1, 2, 4 (over the low ring 3), 5, 6, 8, 9, 10, 11, 12, then 13, let go too soon.
 */
const HOLDS: [press: number, letGo: number][] = [
  [80, 118], [138, 266], [283, 317], [343, 378], [398, 503], [529, 564], [608, 642], [674, 696], [716, 750], [758, 803], [829, 863], [874, 890],
];
/** The swipe up that shortens the vine, during the hold on ring 5. */
const REEL = 445;

export default (async (d) => {
  let next = 0;
  let reeled = false;
  let caught = false;
  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const step = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) {
      // The very first step also catches the round up with the time the take-over took: a small one.
      await d.step(caught && tick - now > 3 ? tick - now - 2 : 0.5);
      caught = true;
    }
  };
  const thumb = await d.world(300, 700);
  const events = HOLDS.flatMap(([a, b]) => [[a, true], [b, false]] as [number, boolean][]);
  const to = async (until: number) => {
    for (;;) {
      const e = events[next];
      if (!reeled && until >= REEL && (!e || e[0] > REEL)) {
        reeled = true;
        await step(REEL - 6);
        for (let k = 1; k <= 16; k++) {
          await d.move([thumb[0], thumb[1] - (k <= 5 ? k * 4 : k === 6 ? 26 : 26 + Math.min(20, (k - 6) * 2))]);
          await d.step();
        }
        continue;
      }
      if (!e || e[0] > until) break;
      next++;
      await step(e[0] - 1);
      if (e[1]) await d.press(thumb);
      else await d.release();
      await step(e[0]);
      const s = await d.state<SwingRaceState>();
      d.log(`${e[1] ? "press" : "let go"} ${e[0]}: tick ${s.tick} ring ${s.rope} at ${s.x >> 8},${s.y >> 8}`);
    }
    await step(until);
  };
  const check = async (what: string, ok: (s: SwingRaceState) => boolean) => {
    const s = await d.state<SwingRaceState>();
    d.log(what, `tick ${s.tick} ring ${s.rope} at ${s.x >> 8},${s.y >> 8} vine ${s.len >> 8} skips ${s.race.skips} falls ${s.race.falls}`);
    if (!ok(s)) throw new Error(`off the plan: ${what}`);
  };

  await step(46);
  await d.clip("Hold to grab, let go to fly", () => to(210));
  await check("ring 1", (s) => s.rope === 1);
  await to(214);
  await d.clip("Skip the low ring to save time", () => to(395), { place: 4 });
  await check("past the low ring", (s) => s.race.skips === 1 && s.race.falls === 0);
  await to(400);
  await d.clip("Swipe up for a shorter vine", () => to(552), { place: 3 });
  await check("ring 6", (s) => s.rope === 6);
  await to(672);
  await d.clip("Early flies low, late flies high", () => to(820), { place: 2 });
  await check("ring 11", (s) => s.race.falls === 0);
  await to(823);
  await d.clip("Fall, back to your last vine", async () => {
    await to(930);
    await d.skipTo((s) => s.race.falls === 1, 120);
    await d.step(132);
  }, { place: 5 });
  await check("back on the vine", (s) => s.race.falls === 1 && s.rope === 13);
}) satisfies Play;
