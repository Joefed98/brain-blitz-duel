import type { OrbitRaceState } from "../../../src/lib/arcade/orbitRace";
import { raceOptions, type RaceOption } from "../../orbit-race-oracle";
import type { Play, Pt } from "../lib";

/** One tap anywhere launches: the thumb taps low at the right, clear of the rocket. Every launch is picked from what the planner sees. */
export default (async (d) => {
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").boundingBox())!;
  const thumb: Pt = [box.x + box.width * 0.8, box.y + box.height * 0.84];
  const state = () => d.state<OrbitRaceState>();
  /** Waits for the launch that lands as asked, with ticks to spare either side, and taps on it. */
  const launch = async (want: (o: RaceOption) => boolean, best: (o: RaceOption) => number, look = 260) => {
    const s = await state();
    const o = raceOptions(s, look).filter(want).sort((a, b) => best(a) - best(b))[0];
    if (!o) throw new Error(`orbit: no such launch from planet ${s.cur}`);
    // The last ticks one at a time: a moon's launch has a single tick.
    await d.step(o.t - 5 - s.tick);
    while ((await d.tick()) < o.t - 1) await d.step();
    await d.press(thumb);
    await d.step(6);
    await d.release();
    d.log(`planned ${o.t}, let go ${(await state()).releaseTick}, to ${o.flight.hit} ${o.flight.to}`);
    if (o.flight.hit === "planet") await d.skipTo((n: OrbitRaceState) => n.cur === o.flight.to && !n.flying, 200);
    return o;
  };
  const to = (i: number) => (o: RaceOption) => o.flight.hit === "planet" && o.flight.to === i;
  // The round's first moments may still owe a few ticks: they come with the next steps.
  for (let was = -9, now = await d.tick(); now - was > 1; ) {
    was = now;
    await d.step();
    now = await d.tick();
  }
  await d.clip("Tap to launch", async () => {
    await launch(to(1), (o) => o.t + 3 * Math.abs(o.room - 5));
    await d.wait(1300);
  });
  await d.clip("Wait for a longer flight", async () => {
    const on = await d.tick();
    await launch((o) => to(3)(o) && o.charge > 65000 && o.t > on + 150, (o) => o.t - 2 * o.room);
    await d.wait(1000);
  });
  await launch(to(4), (o) => o.t, 60).catch(() => launch(to(4), (o) => o.t));
  await launch(to(3), (o) => o.t - 3 * o.room);
  await d.wait(400);
  await d.clip("Near the middle charges faster", async () => {
    await launch(to(4), (o) => o.flight.depth + o.t / 10, 130);
    await d.wait(2400);
  });
  await launch(to(3), (o) => o.t - 3 * o.room);
  let from = await d.tick();
  await d.clip("Moon rings speed you up", async () => {
    await launch((o) => to(5)(o) && o.flight.slung, (o) => Math.abs(o.t - from - 80));
    await d.wait(1200);
  });
  await launch(to(6), (o) => o.t - 3 * o.room);
  from = await d.tick();
  await d.clip("Miss, back to the checkpoint", async () => {
    await launch((o) => o.flight.to < 0 && o.flight.hit !== "crash" && o.room >= 6, (o) => Math.abs(o.t - from - 40));
    await d.wait(2600);
  });
}) satisfies Play;
