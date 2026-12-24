import type { BrkState } from "../../../src/lib/arcade/breaker";
import type { Play } from "../lib";

/** The thumb rides on the wood under the paddle. */
const PAD_Y = 752;

/**
 * Planned in the sim (the example's own wall): launched from the left at tick 150 the ball lands at 319, 626 (settled:
 * charged, through three glass bricks) and 804, and the Double Ball it frees comes down on the paddle at 885.
 */
export default (async (d) => {
  let at = 0;
  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const to = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) await d.step(tick - now > 3 ? tick - now - 2 : 0.5);
  };
  const spot = (x: number) => d.world(x, PAD_Y);
  const lay = async () => {
    at = (await d.state<BrkState>()).paddleX;
    await d.press(await spot(at));
    await d.step(10);
  };
  /** From `tick`, the paddle goes to `x` at `speed` a tick. */
  const slide = async (tick: number, x: number, speed: number) => {
    await to(tick);
    while (at !== x) {
      at += Math.max(-speed, Math.min(speed, x - at));
      await d.move(await spot(at));
      await d.step();
    }
  };
  const want = (what: string, ok: boolean) => {
    if (!ok) throw new Error(`off the plan: ${what}`);
  };

  await to(62);
  await d.clip("Drag to move, tap to launch", async () => {
    await to(76);
    await lay();
    await slide(88, 60, 4);
    await to(130);
    await d.release();
    await to(145);
    await d.press(await spot(60));
    await to(149);
    await d.release();
    await to(258);
  });
  want("launched", (await d.state<BrkState>()).hits > 0);
  await d.clip("The paddle’s ends send it wide", async () => {
    await to(280);
    await lay();
    await slide(300, 102, 3);
    await to(400);
  });
  await slide(420, 130, 4);
  await to(485);
  await d.clip("Hold still to charge the ball", async () => {
    await slide(505, 284, 6);
    await to(750);
  });
  want("one charged", (await d.state<BrkState>()).charged === 1);
  await slide(751, 238, 5);
  await to(775);
  await d.clip("Catch powers, tap to use one", async () => {
    await slide(822, 275, 3);
    await to(897);
    await d.release();
    await to(925);
    want("caught", (await d.state<BrkState>()).queue!.length === 1);
    await d.press(await spot(275));
    await to(929);
    await d.release();
    await to(1010);
  });
  want("two balls", (await d.state<BrkState>()).balls.length === 2);
  // Both balls go: the paddle waits at the side they are not on.
  await lay();
  const away = async (s: BrkState) => {
    const low = s.balls.filter((b) => b.vy > 0).sort((a, b) => b.y - a.y)[0];
    if (low && low.y > 420 * 256) await slide(0, low.x / 256 > 210 ? 60 : 360, 8);
  };
  await d.skipTo((s: BrkState) => s.balls.length === 1, 1500, away);
  await d.skipTo((s: BrkState) => s.balls[0]!.vy > 0 && s.balls[0]!.y > 400 * 256, 1500, away);
  const { losses } = await d.state<BrkState>();
  await d.clip("Losing the ball costs a life", async () => {
    await d.skipTo((s: BrkState) => s.losses > losses, 200);
    await d.wait(1700);
  });
  await d.release();
}) satisfies Play;
