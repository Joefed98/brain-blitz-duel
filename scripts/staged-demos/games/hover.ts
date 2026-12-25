import type { HoverRaceState } from "../../../src/lib/arcade/hoverRace";
import type { Play } from "../lib";

/** The oracle's flight of the example (scripts/hoverRace-oracle.ts) to tick 712, then a boost with time to see the bar full, and a climb made too late for a wall. */
const TAPS = [192, 264, 287, 298, 311, 327, 337, 347, 359, 371, 436, 472, 532, 546, 563, 582, 641, 658, 668, 678, 691, 750, 795, 823, 850, 886, 916, 962];
const BOOST = 776;
const BAR = `[aria-label="Swipe right to boost"]`;

export default (async (d) => {
  let next = 0;
  let boosted = false;
  let caught = false;
  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const step = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) {
      // The very first step also catches the round up with the time the take-over took: a small one.
      await d.step(caught && tick - now > 3 ? tick - now - 2 : 0.5);
      caught = true;
    }
  };
  const thumb = await d.world(262, 520);
  const to = async (until: number) => {
    for (;;) {
      const t = TAPS[next];
      if (!boosted && until >= BOOST && (t === undefined || t > BOOST)) {
        // Along the bar at the foot, across the swipe's length just as the tick comes.
        boosted = true;
        await step(BOOST - 19);
        await d.press(BAR, 0.24, 0.5);
        await d.step(4);
        for (let k = 1; k <= 24; k++) {
          await d.move(await d.pt(BAR, 0.24 + (k <= 14 ? k * 0.0095 : k === 15 ? 0.15 : 0.15 + (k - 15) * 0.04), 0.5));
          await step(BOOST - 15 + k);
        }
        await d.release();
        continue;
      }
      if (t === undefined || t > until) break;
      next++;
      await step(t - 1);
      await d.press(thumb);
      await d.step(5);
      await d.release();
    }
    await step(until);
  };
  const check = async (what: string, ok: (s: HoverRaceState) => boolean) => {
    const s = await d.state<HoverRaceState>();
    d.log(what, `tick ${s.tick} y ${s.y >> 8} next ${s.next} right ${s.right} charge ${s.charge} stored ${s.stored} boosts ${s.boosts} shields ${s.shields}`);
    if (!ok(s)) throw new Error(`off the plan: ${what}`);
  };

  await step(48);
  await d.clip("Tap as the lights go green", () => to(262));
  await check("away", (s) => s.flying === 1);
  await d.clip("Follow the arrows", () => to(512));
  await check("up and down", (s) => s.right === 2);
  await d.clip("Sideways means fly level", () => to(712));
  await check("level", (s) => s.right === 4);
  await d.clip("Bar full? Swipe right along it", () => to(876));
  await check("boosted", (s) => s.boosts === 1 && s.right === 6);
  await d.clip("A hit costs a shield", () => to(1004));
  await check("one ring gone", (s) => s.shields === 1 && s.wrecks === 0);
}) satisfies Play;
