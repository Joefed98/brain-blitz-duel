import type { SwingRaceState } from "../../../src/lib/arcade/swingRace";
import { bodyOf, follow, swingOptions, SWP, type Hold, type SwingOption } from "../../swing-race-oracle";
import type { Play } from "../lib";

/** The fewest ticks a vine is held: a swing that can be seen, not the quickest one. */
const SEEN = 26;
type Want = (o: SwingOption, h: Hold) => boolean;

/** Each swing is planned with the race's own planner (swing-race-oracle.ts) from where the Captain really hangs. */
export default (async (d) => {
  let caught = false;
  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const step = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) {
      // The very first step also catches the round up with the time the take-over took: a small one.
      await d.step(caught && tick - now > 3 ? tick - now - 2 : 0.5);
      caught = true;
    }
  };
  const now = () => d.state<SwingRaceState>();
  const thumb = await d.world(300, 640);
  const check = async (what: string, ok: (s: SwingRaceState) => boolean) => {
    const s = await now();
    d.log(what, `tick ${s.tick} ring ${s.rope} at ${s.x >> 8},${s.y >> 8} vine ${s.len >> 8} skips ${s.race.skips} falls ${s.race.falls}`);
    if (!ok(s)) throw new Error(`off the plan: ${what}`);
  };
  const low = (await now()).race.low;
  let since = 0;
  const hang = (s: SwingRaceState): Hold => ({ ledge: false, at: s.rope, tick: s.tick, free: Math.max(s.tick + 2, since + SWP.gap), b: bodyOf(s), ax: s.anchors[s.rope]!.x, ay: s.anchors[s.rope]!.y, from: null, events: [], finish: false });
  /** The next swing: the release with the most room that leads on to another, `deep` swings ahead. */
  const pick = (s: SwingRaceState, h: Hold, want: Want, reels: readonly number[], deep: number): SwingOption | null => {
    const ways = swingOptions(s, h, 80, reels)
      .filter((o) => !o.ledge && !o.finish && o.let - since >= (deep === 2 ? SEEN : SEEN - 5) && o.room >= 4 && want(o, h))
      .sort((a, b) => b.room - a.room || a.tick - b.tick)
      .slice(0, 40);
    if (!deep) return ways[0] ?? null;
    for (const o of ways) {
      const was = since;
      since = o.take;
      const on = follow(s, h, o);
      const good = on !== null && pick(s, on, plain, [0], deep - 1) !== null;
      since = was;
      if (good) return o;
    }
    return null;
  };
  const plain: Want = (o, h) => o.to <= h.at + 2 && !low.includes(o.to);
  /** One swing: let go, fly, grab. */
  const swing = async (want: Want = plain, reels: readonly number[] = [0]) => {
    const s = await now();
    const o = pick(s, hang(s), want, reels, 2) ?? pick(s, hang(s), want, reels, 1) ?? pick(s, hang(s), want, reels, 0);
    if (!o) throw new Error(`swing: no way on from ring ${s.rope} at tick ${s.tick}`);
    if (o.reel) {
      // The thumb slides up as it holds: the vine shortens as it passes 24 px.
      await step(o.reel - 5);
      for (const [k, px] of [[-4, 6], [-3, 12], [-2, 18], [-1, 27], [0, 34], [1, 40], [2, 44]] as const) {
        await step(o.reel + k);
        await d.move([thumb[0], thumb[1] - px]);
      }
    }
    await step(o.let - 1);
    await d.release();
    await step(o.take - 1);
    await d.press(thumb);
    await step(o.take + 1);
    since = o.take;
    const t = await now();
    d.log(`let go ${o.let}, room ${o.room}: ring ${s.rope} to ${t.rope}, tick ${t.tick}`);
    if (t.rope !== o.to) throw new Error(`off the plan: ring ${t.rope}, not ${o.to}`);
  };
  const swings = async (n: number) => {
    for (let k = 0; k < n; k++) await swing();
  };

  await step(26);
  await d.clip("Hold to grab, let go to fly", async () => {
    await step(48);
    await d.press(thumb);
    await step(51);
    since = 49;
    await swings(5);
  });
  await check("five swings on", (s) => s.race.falls === 0 && s.rope >= 4);
  await d.clip("Let go while the ring is green", () => swings(5));
  await check("ten swings on", (s) => s.race.falls === 0 && s.rope >= 9);
  // Up to a swing before the low ring.
  while (!low.includes((await now()).rope + 2) && !low.includes((await now()).rope + 1)) await swing((o, h) => o.to === h.at + 1 || (plain(o, h) && !low.includes(h.at + 1)));
  await d.clip("Skip the low ring to save time", async () => {
    if (!low.includes((await now()).rope + 1)) await swing((o, h) => o.to === h.at + 1);
    await swing((o, h) => o.to === h.at + 2);
    await swing();
  }, { place: 4 });
  await check("past the low ring", (s) => s.race.skips === 1 && s.race.falls === 0);
  await swing();
  await d.step(1);
  const { len } = await now();
  await d.clip("Swipe up for a shorter vine", async () => {
    await swing(plain, [10, 12, 14]);
    await swings(2);
  }, { place: 3 });
  d.log(`vine was ${len >> 8}`);
  await swing();
  await d.clip("Fall, back to your last vine", async () => {
    await d.step(10);
    await d.release();
    if (!(await d.skipTo((s) => s.race.falls === 1, 160))) throw new Error("swing: he never fell");
    await d.step(130);
  }, { place: 5 });
  await check("back on the vine", (s) => s.race.falls === 1);
}) satisfies Play;
