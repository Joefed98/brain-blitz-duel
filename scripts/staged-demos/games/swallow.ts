import { ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { swallowGameFor, type SwallowState } from "../../../src/lib/arcade/swallow";
import { HUNTERS, hunt, mindOf, rndOf, type Hunter } from "../../swallow-bots";
import type { Play } from "../lib";

/** The check's own hunter (swallow-bots.ts) picks the way from the live state; the thumb leans the stick there. */
const WAY: Hunter = { ...HUNTERS.great, noise: 0 };

/** Whole pixels, cut towards the middle, so the thumb never pulls the stick's own middle along. */
const toward = (at: { x: number; y: number }, e: ArcadeInputEvent) => {
  at.x = Math.trunc(at.x + (e.a - at.x) * 0.6);
  at.y = Math.trunc(at.y + (e.b - at.y) * 0.6);
};
const game = swallowGameFor("normal", 2);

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
  const now = () => d.state<SwallowState>();
  const mind = mindOf();
  const rnd = rndOf(1);
  const home = await d.world(240, 560);
  const lean = { x: 0, y: 0 };
  /** Steers to `until`: the thumb goes most of the way to each new lean at once, as a thumb does. */
  const steer = async (until: number) => {
    for (let s = await now(); s.tick < until && !s.ended; s = await now()) {
      const e = hunt(s, mind, WAY, rnd);
      if (e) {
        toward(lean, e);
        await d.move([home[0] + lean.x, home[1] + lean.y]);
      }
      await step(Math.min(until, s.tick + WAY.look));
    }
  };
  const check = async (what: string, ok: (s: SwallowState) => boolean) => {
    const s = await now();
    d.log(what, `tick ${s.tick} worlds ${s.eaten} skims ${s.skims} bumps ${s.bumps} ended ${s.ended}`);
    if (!ok(s)) throw new Error(`off the plan: ${what}`);
  };

  await step(20);
  await d.clip("Push: the hole goes that way", async () => {
    await step(38);
    await d.press(home);
    await steer(245);
  });
  await check("the first worlds", (s) => s.eaten >= 2);
  await steer(845);
  await d.clip("Eat what is smaller, and grow", () => steer(1065));
  await check("bigger", (s) => s.eaten >= 15);
  /** Unseen, on to `before` ticks short of the moment `test` holds, found by steering a copy of the round ahead. */
  const upTo = async (before: number, test: (s: SwallowState) => boolean) => {
    const from = await now();
    const ahead = { ...mind };
    const at = { ...lean };
    let s = from;
    let send: ArcadeInputEvent | null = null;
    while (!test(s)) {
      if (s.ended) throw new Error("swallow: it never comes");
      const e = (s.tick - from.tick) % WAY.look ? null : hunt(s, ahead, WAY, rnd);
      if (e) {
        toward(at, e);
        send = { t: 0, k: ARCADE_INPUT_DRAG, a: at.x, b: at.y, c: 0, d: 0 };
      }
      s = game.step(s, send && { ...send, t: s.tick + 1 });
      send = null;
    }
    d.log(`ahead: tick ${s.tick}`);
    if (s.tick - before <= from.tick) throw new Error(`swallow: at ${s.tick}, too soon after ${from.tick}`);
    await steer(from.tick + Math.floor((s.tick - before - from.tick) / WAY.look) * WAY.look);
    return s.tick;
  };
  const eaten = await upTo(205, (s) => s.skims === 1);
  await d.clip("Skim a bigger world to strip it", () => steer(eaten + 25));
  await check("stripped and eaten", (s) => s.skims >= 1);
  const end = await upTo(195, (s) => s.ended === 1);
  await d.clip("Then strip the sun and swallow it", async () => {
    await steer(end);
    await d.wait(700);
  });
  await check("the sun is gone", (s) => s.ended === 1);
}) satisfies Play;
