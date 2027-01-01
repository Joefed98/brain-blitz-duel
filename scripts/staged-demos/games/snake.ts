import { SNAKE_INPUT_TURN, type SnakeState } from "../../../src/lib/arcade/snake";
import { meteorRushFor, type SnakeRushState } from "../../../src/lib/arcade/meteorRush";
import type { Play, Pt } from "../lib";

/**
 * One flight, squares each way, a part a clip: a star by two swipes; two lanes to two more; the gold star, then the sure
 * ones; past its own tail, then the rocks and through the gate; the wormhole that comes out beside a star and
 * on to the next; round into its own tail.
 */
const ROUTE = `R11 D12 L6 | U24 R9 U4 | U4 L4 D13 D1 L2 U8 | R1 U15 L5 D8 D4 L5 U4 | U2 R1 U4 L6 U1 | L1 D4 R4 U3`;
const CLIPS: { caption: string; thumb: Pt; more: number }[] = [
  { caption: "Swipe to turn", thumb: [110, 560], more: 6 },
  { caption: "Lanes are twice as fast", thumb: [150, 440], more: 4 },
  { caption: "Gold goes soon. Is it worth it?", thumb: [170, 420], more: 2 },
  { caption: "Skim a rock or your tail for speed", thumb: [120, 420], more: 0 },
  { caption: "In one, out of its twin", thumb: [250, 500], more: 8 },
  { caption: "Your tail grows. Don’t hit it", thumb: [250, 500], more: 76 },
];
const WAYS = "URDL";
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];
/** A swipe crosses the game's 24 px on its third 11 px tick, and runs on for two more. */
const REACH = 11;
const CROSSES = 3;
const RUNS_ON = 2;

export default (async (d) => {
  // The route in the sim: the tick each turn is asked for (the middle of the square before it), and where each part ends.
  const game = meteorRushFor("normal");
  const turns: { at: number; way: number; clip: number }[] = [];
  const ends: number[] = [];
  const heads: number[] = [];
  let s = game.init(d.puzzle.seed as number) as SnakeRushState;
  const step = (way: number | null) => {
    s = game.step(s, way === null ? null : { t: s.tick + 1, k: SNAKE_INPUT_TURN, a: way, b: 0, c: 0, d: 0 }) as SnakeRushState;
    heads[s.tick] = s.body[0]!;
  };
  for (const [clip, part] of ROUTE.split("|").entries()) {
    for (const leg of part.trim().split(/\s+/)) {
      const way = WAYS.indexOf(leg[0]!);
      for (let i = 0; i < Number(leg.slice(1)); i++) {
        const turn = way !== s.dir;
        const was = { tick: s.tick, head: s.body[0], grace: s.grace };
        step(turn ? way : null);
        while (s.body[0] === was.head && s.grace === was.grace) step(null);
        if (turn) turns.push({ at: was.tick + Math.ceil((s.tick - was.tick) / 2), way, clip });
      }
    }
    ends.push(s.tick);
  }
  for (let i = 0; i < 90; i++) step(null);
  d.log({ turns: turns.map((t) => `${WAYS[t.way]}${t.at}`).join(" "), ends });

  /** Runs the round to exactly `tick`: the last ticks in half steps, since one long step can land a tick past. */
  const to = async (tick: number) => {
    for (let now = await d.tick(); now < tick; now = await d.tick()) await d.step(tick - now > 2 ? tick - now - 1 : 0.5);
  };
  let done = 0;
  /** Plays the flight to `until`: a swipe a turn, and turns close together in one bent stroke, as a thumb makes them. */
  const play = async (until: number) => {
    while (done < turns.length && turns[done]!.at <= until) {
      const first = turns[done]!;
      let [x, y] = CLIPS[first.clip]!.thumb;
      x -= DX[first.way]! * 25;
      y -= DY[first.way]! * 25;
      await to(first.at - CROSSES - 6);
      await d.press([x, y]);
      for (let turn: (typeof turns)[number] | undefined = first; turn; ) {
        const next: (typeof turns)[number] | undefined = turns[done + 1];
        const bends = next !== undefined && next.at - turn.at < 16;
        await to(turn.at - CROSSES);
        const last = bends ? Math.min(turn.at + RUNS_ON, next.at - CROSSES) : turn.at + RUNS_ON;
        for (let t = turn.at - CROSSES + 1; t <= last; t++) {
          x += DX[turn.way]! * REACH;
          y += DY[turn.way]! * REACH;
          await d.move([x, y]);
          await to(t);
        }
        done++;
        turn = bends ? next : undefined;
      }
      await to((await d.tick()) + 2);
      await d.release();
    }
    await to(until);
    const now = await d.state<SnakeState>();
    if (now.body[0] !== heads[now.tick]) throw new Error(`off the plan at tick ${now.tick}: on ${now.body[0]}, planned ${heads[now.tick]}`);
    d.log(`tick ${now.tick}: ${now.eaten} stars, ${now.goldsEaten} gold, ${now.ru?.skims} skims, tail ${now.body.length}`);
  };

  // The round first makes up the time its loading took, a dozen ticks a step: no swipe before that is done.
  for (let was = await d.tick(), even = 0; even < 3; ) {
    await d.step(1);
    const now = await d.tick();
    even = now - was > 2 ? 0 : even + 1;
    was = now;
  }
  const from = await d.tick();
  d.log(`steady from tick ${from}`);
  if (from > turns[0]!.at - 9) throw new Error(`loading took too long (tick ${from}): record it again`);
  for (const [i, { caption, more }] of CLIPS.entries()) await d.clip(caption, () => play(ends[i]! + more));
}) satisfies Play;
