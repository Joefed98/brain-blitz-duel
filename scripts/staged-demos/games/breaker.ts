import { ARCADE_INPUT_BUTTON, ARCADE_INPUT_DRAG, type ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { BRK16_LASER, BRK17_LAST, breakerGameFor, brkPaddleY, BRK_REV_LAUNCH, type BrkState } from "../../../src/lib/arcade/breaker";
import type { Play } from "../lib";

/** The thumb rides on the wood under the paddle. */
const PAD_Y = 752;
const game = breakerGameFor(BRK_REV_LAUNCH);
/** The thumb's pace, px a tick (quicker where the play is not shown), and the ticks it waits after a landing before it moves. */
const SHOWN = 5;
const UNSEEN = 45;
let pace = SHOWN;
const LOOK = 14;
const lineFp = brkPaddleY(game.init(1)) * 256;
const left = (s: BrkState) => s.bricks.filter((hp) => hp > 0).length;

const drag = (s: BrkState, x: number): ArcadeInputEvent | null => (s.aimX === x ? null : { t: s.tick + 1, k: ARCADE_INPUT_DRAG, a: s.aimX + Math.max(-pace, Math.min(pace, x - s.aimX)), b: 0, c: 0, d: 0 });
/** Played on in the sim until a ball has landed (or is held, or lost), the thumb going to `x` from `from`. */
function landed(s: BrkState, x: number, from: number): BrkState {
  let c = s;
  for (let i = 0; i < 400 && !game.isOver(c); i++) {
    const n = game.step(c, c.tick >= from ? drag(c, x) : null);
    if (n.hold! > 0 || n.losses > c.losses || n.balls.some((b, k) => b.vy < 0 && (c.balls[k]?.vy ?? 0) > 0 && b.y > lineFp - 60 * 256)) return n;
    c = n;
  }
  return c;
}
/** The landing worth most, the ones a pixel or two either side of it as good: where the paddle goes for the next ball. */
function choose(s: BrkState, from: number, worth: (at: BrkState, x: number) => number): number {
  const value = new Map<number, number>();
  for (let x = 54; x <= 366; x += 2) {
    const at = landed(s, x, from);
    value.set(x, at.losses > s.losses || Math.abs(at.aimX - x) > 0 ? -1e6 : worth(at, x));
  }
  let best = 210;
  let top = -1e9;
  for (const [x] of value) {
    const w = Math.min(...[-2, 0, 2].map((d) => value.get(x + d) ?? -1e6));
    if (w > top) [top, best] = [w, x];
  }
  return best;
}
/** After a landing: what the ball does up to the time it comes down again. */
function after(at: BrkState): BrkState {
  let c = at;
  for (let i = 0; i < 260 && !game.isOver(c); i++) {
    c = game.step(c, null);
    if (c.balls.some((b) => b.vy > 0 && b.y > lineFp - 90 * 256)) break;
  }
  return c;
}

/**
 * One Normal round, planned as it goes from the round's own state in the sim: launched, a charged return through the glass, a power
 * caught and used, then (played, not shown) down to the last three bricks and the last launch.
 */
export default (async (d) => {
  let at = 0;
  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const to = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) await d.step(tick - now > 3 ? tick - now - 2 : 0.5);
  };
  const now = () => d.state<BrkState>();
  const spot = (x: number) => d.world(x, PAD_Y);
  const lay = async () => {
    at = (await now()).aimX;
    await d.press(await spot(at));
    await d.step(10);
  };
  const slide = async (x: number, speed = pace) => {
    while (at !== x) {
      at += Math.max(-speed, Math.min(speed, x - at));
      await d.move(await spot(at));
      await d.step();
    }
  };
  const want = (what: string, ok: boolean) => {
    if (!ok) throw new Error(`off the plan: ${what}`);
  };
  /** Up to the next landing with the paddle at the best place for it. */
  const next = async (worth: (at: BrkState, x: number) => number) => {
    const s = await now();
    const x = choose(s, s.tick + LOOK, worth);
    await d.step(LOOK);
    await slide(x);
    const end = landed(await now(), x, 1e9).tick;
    await to(end + 1);
  };

  await to(62);
  await d.clip("Drag to move, tap to launch", async () => {
    await to(76);
    await lay();
    await slide(110, 4);
    await to(126);
    await d.release();
    await to(141);
    await d.press(await spot(110));
    await to(145);
    await d.release();
    await to(250);
  });
  want("launched", (await now()).hits > 0);
  await lay();
  // The charge: a landing the paddle reaches early, and as much glass as the ball will pass through.
  const rides = (s: BrkState) => (c: BrkState) => (c.charged! > s.charged! ? (after(c).rode! - s.rode!) * 10 : 0);
  for (let i = 0; i < 12; i++) {
    const s = await now();
    const x = choose(s, s.tick + LOOK, rides(s));
    const got = after(landed(s, x, s.tick + LOOK)).rode! - s.rode!;
    d.log(`charge try ${i}: tick ${s.tick} to ${x}, ${got} hits`);
    if (got >= 4) break;
    await next(rides(s));
  }
  await d.clip("Stand still early to charge it", async () => {
    const s = await now();
    await next(rides(s));
    want("charged", (await now()).charged! > s.charged!);
    await d.step(135);
  });
  pace = UNSEEN;
  // A multi-ball on its way down that the paddle can meet and still be back for the ball.
  let fallen = false;
  for (let i = 0; i < 40 && !fallen; i++) {
    const s = await now();
    await next((c) => {
      const f = after(c);
      return (f.hits - s.hits) * 2 + f.capsules.filter((p) => p.kind !== BRK16_LASER).length * 30 - (f.losses - s.losses) * 500;
    });
    fallen = await d.skipTo((n: BrkState) => n.capsules.some((p) => p.kind !== BRK16_LASER && p.y > 330 * 256), 110);
  }
  want("a power falling", fallen);
  pace = SHOWN;
  await d.clip("Catch powers, tap to use one", async () => {
    const s = await now();
    const cap = s.capsules.find((p) => p.kind !== BRK16_LASER)!;
    await slide(Math.max(54, Math.min(366, Math.round(cap.x / 256))), 4);
    await d.skipTo((n: BrkState) => n.queue!.length > 0, 260);
    want("caught", (await now()).queue!.length > 0);
    await d.release();
    await d.step(24);
    await d.press(await spot(at));
    await d.step(4);
    await d.release();
    await d.step(90);
  });
  want("more balls", (await now()).balls.length > 1);
  await lay();
  pace = UNSEEN;
  // Down to the last few bricks, unseen.
  for (let i = 0; i < 90; i++) {
    const s = await now();
    if (left(s) <= BRK17_LAST) break;
    // A power is used as it comes, with a few bricks still up.
    if (s.queue!.length && left(s) > 8) {
      await d.release();
      await d.press(await spot(at));
      await d.step(3);
      await d.release();
      await lay();
    }
    await next((c) => {
      const f = after(c);
      return (f.hits - s.hits) * 3 + (f.powerUps - s.powerUps) * 9 - (left(f) < 2 ? 200 : 0) - (f.losses - s.losses) * 500;
    });
  }
  // They stand: the lights come up in time for the ball that has just left the paddle, and the thumb can be under it, still.
  const holds = (s: BrkState) => (c: BrkState) => (c.hold! > 0 && c.shots === s.shots && c.tick > s.tick + 130 ? 100 - Math.abs(c.aimX - 210) / 10 : 0);
  let ready = false;
  pace = SHOWN;
  for (let i = 0; i < 12 && !ready; i++) {
    const s = await now();
    const plan = left(s) <= BRK17_LAST && s.balls.length === 1 && !s.hold ? landed(s, choose(s, s.tick + LOOK, holds(s)), s.tick + LOOK) : null;
    d.log(`tick ${s.tick}: ${left(s)} bricks, ${s.dry} ticks dry, ${s.balls.length} balls`);
    ready = plan !== null && holds(s)(plan) > 0;
    if (!ready) await next((c) => -(after(c).hits - s.hits) * 10 - (after(c).losses - s.losses) * 500);
  }
  want("the last three", ready);
  await d.clip("Last three: a still catch holds it", async () => {
    const s = await now();
    const x = choose(s, s.tick + LOOK, holds(s));
    await d.step(LOOK);
    await slide(x);
    await d.skipTo((n: BrkState) => n.hold! > 0, 300);
    want("held", (await now()).hold! > 0);
    await d.step(34);
  });
  await d.clip("Drag to aim, let go to fire", async () => {
    const s = await now();
    // The aim, a slow drag away, that breaks a brick soonest, a px either side of it too.
    const breaks = (x: number) => {
      let c = s;
      while (c.aimX !== x) c = game.step(c, { t: c.tick + 1, k: ARCADE_INPUT_DRAG, a: c.aimX + Math.max(-1, Math.min(1, x - c.aimX)), b: 0, c: 0, d: 0 });
      for (let i = 0; i < 14; i++) c = game.step(c, null);
      c = game.step(c, { t: c.tick + 1, k: ARCADE_INPUT_BUTTON, a: 0, b: 0, c: 0, d: 0 });
      if (c.shots! === s.shots!) return 1e6;
      for (let i = 0; i < 150; i++) {
        const n = game.step(c, null);
        if (left(n) < left(c)) return i;
        c = n;
      }
      return 1e6;
    };
    let pick = at;
    let top = 1e6;
    for (let dx = -120; dx <= 120; dx += 1) {
      const x = s.paddleX + dx;
      if (x < 8 || x > 412 || Math.abs(dx) < 50 || Math.abs(dx) > 74) continue;
      const w = Math.max(breaks(x - 1), breaks(x), breaks(x + 1));
      if (w < top) [top, pick] = [w, x];
    }
    d.log(`aim ${pick - s.paddleX}, a brick after ${top} ticks`);
    want("an aim", top < 1e6);
    await slide(pick, 1);
    await d.step(12);
    await d.release();
    await d.skipTo((n: BrkState) => left(n) < left(s), 200);
    want("a brick broken", left(await now()) < left(s));
    await d.step(75);
  });
}) satisfies Play;
