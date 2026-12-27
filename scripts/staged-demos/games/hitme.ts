import type { HmState } from "../../../src/lib/arcade/hitme";
import { hitmeGameFor, hmCard, hmTotal } from "../../../src/lib/arcade/hitme";
import { proveEvents } from "../../hitme-lib";
import type { Play, Pt } from "../lib";

/** Ticks a flick takes, thumb down to thumb up, and between two moves of the plan. */
const FLICK = 15;
const EVERY = 54;

/** The game's own prover plays the example unhurried (hitme-lib.ts); the thumb flicks its cards and taps its guns. */
export default (async (d) => {
  const deck: Pt = await d.world(195, 650);
  const tray = (lane: number, y: number) => d.world(97.5 * lane + 48.75, y);
  const flick = async (lane: number, step: () => Promise<void>) => {
    const to = await tray(lane, 560);
    await d.press(deck);
    await step();
    for (let i = 1; i < FLICK; i++) {
      const f = 1 - (1 - i / (FLICK - 1)) ** 2;
      await d.move([deck[0] + (to[0] - deck[0]) * f, deck[1] + (to[1] - deck[1]) * f]);
      await step();
    }
    await d.release();
  };
  const plan = proveEvents(d.puzzle.seed as number, "normal", 60, EVERY);
  const till = async (t: number) => {
    const n = t - (await d.tick());
    if (n > 0) await d.step(n);
  };
  const done = new Set<number>();
  /** Plays the plan up to a tick. */
  const to = async (tick: number) => {
    for (const e of plan) {
      if (done.has(e.t) || e.t > tick) continue;
      done.add(e.t);
      if (e.b) {
        await till(e.t - 6);
        await d.press(await tray(e.a, 527));
        await till(e.t - 1);
        await d.release();
      } else {
        await till(e.t - FLICK - 1);
        await flick(e.a, () => d.step());
      }
    }
    await till(tick);
  };
  const moves = plan.filter((e) => e.t > 40);
  await to(moves[0]!.t - FLICK - 24);
  await d.clip("Flick each card to a gun", () => to(moves[2]!.t + 45));
  // The moments to show, found in the plan itself: a 21 of three cards or more, then one of two, then a gun fired early.
  const game = hitmeGameFor("normal");
  const at = { made: 0, natural: 0, fire: 0 };
  let sim = game.init(d.puzzle.seed as number);
  while (!at.fire && !game.isOver(sim)) {
    const e = plan.find((q) => q.t === sim.tick + 1) ?? null;
    const held = e ? sim.hands[e.a]!.length : 0;
    const was = sim.by21;
    sim = game.step(sim, e);
    if (e && !e.b && sim.by21 > was && held > 1 && !at.made) at.made = e.t;
    else if (e && !e.b && sim.by21 > was && held === 1 && at.made && !at.natural) at.natural = e.t;
    else if (e?.b && at.natural) at.fire = e.t;
  }
  if (!at.fire) throw new Error(`hitme: the example shows no such round ${JSON.stringify(at)}`);
  await to(at.made - 54 - 30);
  await d.clip("Make 21 to clear the whole lane", () => to(at.made + 110));
  await to(at.natural - 30);
  await d.clip("An ace and a ten fire all four", () => to(at.natural + 120));
  await to(at.fire - 30);
  await d.clip("Tap a gun to fire it early", () => to(at.fire + 100));
  // On purpose: card after card to one gun until the next would take it over 21.
  const lane = 1;
  const next = async () => {
    const s = await d.state<HmState>();
    return hmTotal([...s.hands[lane]!, hmCard(s, s.at)]);
  };
  for (let i = 0; i < 6 && (await next()) <= 21; i++) {
    await flick(lane, () => d.step());
    await d.step(20);
  }
  await d.clip("Over 21 jams that gun", async () => {
    await d.step(24);
    await flick(lane, () => d.step());
    await d.step(230);
  });
}) satisfies Play;
