import { SNAKE_INPUT_TURN, type SnakeState } from "../../../src/lib/arcade/snake";
import { snakeLoopsFor } from "../../../src/lib/arcade/snakeLoops";
import type { Play } from "../lib";

/**
 * The whole run, squares each way: a turn and a star, two stars for a longer tail, a loop round the gold star's group, a
 * crash into the tail that is left, a loop round one star, and the wormhole.
 */
const ROUTE = `U9 L2 U8 L6 | D31 R5 U4 L4 D4 | D2 L2 U7 R1 | R2 U8 R1 U4 L2 D2 R2 | R6 D14 | D8`;
const WAYS = "URDL";
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

export default (async (d) => {
  // The route in the sim: the tick each turn is made on, and the tick each part ends on.
  const game = snakeLoopsFor("normal");
  const turns: { t: number; way: number }[] = [];
  const ends: number[] = [];
  let s: SnakeState = game.init(d.puzzle.seed as number);
  const heads: number[] = [];
  for (const part of ROUTE.split("|")) {
    for (const leg of part.trim().split(/\s+/)) {
      const way = WAYS.indexOf(leg[0]!);
      for (let i = 0; i < Number(leg.slice(1)); i++) {
        const turn = way !== s.dir;
        if (turn) turns.push({ t: s.tick + 1, way });
        const { grace } = s;
        const from = s.body[0];
        heads[s.tick] = from!;
        s = game.step(s, turn ? { t: s.tick + 1, k: SNAKE_INPUT_TURN, a: way, b: 0, c: 0, d: 0 } : null);
        heads[s.tick] = s.body[0]!;
        while (s.body[0] === from && s.grace === grace) {
          s = game.step(s, null);
          heads[s.tick] = s.body[0]!;
        }
      }
    }
    ends.push(s.tick);
  }
  d.log({ turns: turns.length, ends });

  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const to = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) await d.step(tick - now > 2 ? tick - now - 1 : 0.5);
  };
  let done = 0;
  /** Plays the route up to `until`; `thumb`: where the swipes are made, slowly enough to follow. */
  const play = async (until: number, thumb?: [number, number]) => {
    for (; done < turns.length && turns[done]!.t <= until; done++) {
      const { t, way } = turns[done]!;
      const [x, y] = thumb ?? [280, 500];
      const at = (px: number): [number, number] => [x + DX[way]! * px, y + DY[way]! * px];
      if (!thumb) {
        await to(t + 1);
        await d.press(at(0));
        await d.move(at(40));
        await d.step();
        await d.release();
        continue;
      }
      // The turn counts two ticks into its square: a step can come a tick short or long.
      await to(t - 5);
      await d.press(at(-40));
      await d.step(4);
      for (let i = 1; i <= 8; i++) {
        await d.move(at(-40 + i * 11));
        await d.step();
      }
      await d.release();
      const now = await d.state();
      d.log(`${WAYS[way]} for ${t}, made by ${now.tick}: on ${now.body[0]}, planned ${heads[now.tick]}, tail ${now.body.length}`);
    }
    await to(until);
    const now = await d.state();
    if (now.body[0] !== heads[now.tick]) throw new Error(`off the plan at tick ${now.tick}: on ${now.body[0]}, planned ${heads[now.tick]}`);
    d.log(`tick ${now.tick}: ${now.eaten} stars, ${now.goldsEaten} gold, tail ${now.body.length}`);
  };

  // The round first makes up the time its loading took, a dozen ticks a step: no swipe before that is done.
  for (let was = await d.tick(), even = 0; even < 4; ) {
    await d.step(1);
    const now = await d.tick();
    even = now - was > 2 ? 0 : even + 1;
    was = now;
  }
  const from = await d.tick();
  d.log(`steady from tick ${from}`);
  if (from > turns[0]!.t - 7) throw new Error(`loading took too long (tick ${from}): record it again`);
  const [turned, gold, crash, loop, warp] = ends as [number, number, number, number, number];
  await d.clip("Swipe to turn", () => play(turned, [250, 560]), { place: 1 });
  await play(gold - 230);
  await d.clip("Circle the gold star’s group", () => play(gold + 23, [280, 400]), { place: 3 });
  await d.clip("Dark tail is a crash", () => play(crash + 79, [280, 400]), { place: 4 });
  await play(crash + 90);
  await d.clip("Cross your bright tail to loop", () => play(loop + 56, [250, 560]), { place: 2 });
  await play(loop + 60);
  await d.clip("In one, out of its twin", () => play(warp + 52, [280, 420]), { place: 5 });
}) satisfies Play;
