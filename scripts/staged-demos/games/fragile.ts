import { fragileInit } from "../../../src/lib/arcade/fragile";
import { fragileFit } from "../../../src/lib/arcade/fragile.renderer";
import { fragilePlay } from "../../fragile-player";
import type { Play, Pt } from "../lib";

/** The proof hand uses normal one-finger swipes. Show the charged group
 * forming, then the gold glass taking the moving ring. No state injection. */
export default (async (d) => {
  const { events } = fragilePlay(d.puzzle.seed, "normal", "great");
  const box = (await d.page.locator("[data-game-region] [data-game-arena]").first().boundingBox())!;
  const { ox, oy, k } = fragileFit(box.width, box.height);
  const at = (x: number, y: number): Pt => [box.x + ox + x * k, box.y + oy + y * k];
  // Wait through a sweep. The first few frames can catch up with Go on
  // a loaded machine. Begin with exactly the same rack and ring phase.
  const start = Math.round(65536 / fragileInit(d.puzzle.seed, "normal").pace);
  let down = false;
  const moves = new Map(
    events.map((e) => [
      start + e.t,
      async () => {
        if (!e.c) await d.release();
        else if (down) await d.move(at(e.a, e.b));
        else await d.press(at(e.a, e.b));
        down = !!e.c;
      },
    ]),
  );
  // One RAF at a time close to a stroke. A 17 ms clock step can cross
  // two 16 ms frames, or none of the game's 60 Hz input boundaries.
  const to = async (tick: number) => {
    for (let now = await d.tick(); now < start + tick;) {
      const task = moves.get(now + 1);
      if (task) await task();
      const next = events.find((e) => e.t + start > now + 1);
      const gap = Math.min(start + tick, next ? start + next.t - 1 : Infinity) - now;
      if (!task && gap > 4) await d.step(gap - 3);
      else await d.page.clock.runFor(16);
      let t = await d.tick();
      for (let i = 0; i < 4 && t === now; i++) {
        await d.page.clock.runFor(16);
        t = await d.tick();
      }
      if (t <= now || (task && t > now + 1)) throw Error("Tick " + now + " advanced to " + t);
      now = t;
    }
    const s = await d.state();
    d.log({ at: s.tick, home: s.banked, marked: s.juggled, launched: s.next, broken: s.smashed });
  };
  await d.step(10);
  await to(-24);
  await d.clip("Flick up from the stand", () => to(146));
  await d.clip("Lift four together to juggle", () => to(320));
  await d.clip("Send gold through the ring", () => to(518));
  await d.clip("The arrow shows the push", () => to(665));
  await d.clip("Fill together for snowflakes", () => to(814));
  await d.clip("Bank five with snowflakes", () => to(1085));
  const s = await d.state();
  d.log({ banked: s.banked, marked: s.juggled, broken: s.smashed });
  if (s.juggled < 5) throw Error("The five marked globes must reach the ring");
}) satisfies Play;
