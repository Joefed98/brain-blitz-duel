import type { BurstState } from "../../../src/lib/arcade/burst";
import type { Play } from "../lib";

const LEFT = `[data-game-controls="pad"] button[aria-label="Move left"]`;
const RIGHT = `[data-game-controls="pad"] button[aria-label="Move right"]`;

/**
 * Wave 1 of the example, planned in the sim: an even split at tick 266, a left-side hit at 419 (both halves go right), a
 * split at 635 whose half in a broken ring joins the other small one at 678, then the two that are left land on the cannon.
 */
export default (async (d) => {
  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const to = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) await d.step(tick - now > 3 ? tick - now - 2 : 0.5);
  };
  /** Holds a side from `tick` until the cannon will stop at `x` (it moves on for the tick the button is let go). */
  const hold = async (tick: number, dir: 1 | -1, x: number) => {
    await to(tick);
    await d.press(dir > 0 ? RIGHT : LEFT, dir > 0 ? 0.85 : 0.15, -0.42);
    await d.skipTo((s) => (x - s.x / 256) * dir <= 5, 60);
    await d.release();
    await d.step(2);
    d.log(`stopped at ${(await d.state<BurstState>()).x / 256}, planned ${x}`);
  };
  const fire = async (tick: number, x: number) => {
    await to(tick);
    await d.press(await d.world(x, 430));
    await d.step(6);
    await d.release();
  };
  const check = async (what: string, ok: (s: BurstState) => boolean) => {
    const s = await d.state<BurstState>();
    d.log(what, `tick ${s.tick} x ${s.x / 256} lives ${s.lives} shield ${s.shield} atoms ${s.balls.length} fusions ${s.fu!.fusions}`);
    if (!ok(s)) throw new Error(`off the plan: ${what}`);
  };

  await to(54);
  await d.clip("Hold to move, tap to fire", async () => {
    await hold(90, 1, 283);
    await fire(231, 110);
    await to(302);
  });
  await check("split", (s) => s.balls.length === 2);
  await d.clip("Hit its left, halves go right", async () => {
    await hold(308, -1, 115);
    await fire(382, 290);
    await to(456);
  });
  await check("both right", (s) => s.balls.length === 3 && s.fu!.side === -1);
  await hold(461, 1, 155);
  await to(496);
  await d.clip("Ringed atoms join and vanish", async () => {
    await fire(614, 300);
    await to(714);
  });
  await check("joined", (s) => s.fu!.fusions === 1 && s.shield === 1);
  await d.clip("A touch costs a life", async () => {
    await hold(718, -1, 75);
    await to(800);
    await check("the shield broke", (s) => s.shield === 0 && s.lives === 3);
    await to(952);
  });
  await check("a life gone", (s) => s.lives === 2);
}) satisfies Play;
