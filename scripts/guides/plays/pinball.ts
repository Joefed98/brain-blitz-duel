import { readFileSync } from "node:fs";

import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { PIN_INPUT_FLIPPERS, PIN_RIGHT } from "../../../src/lib/arcade/pinball";
import { pinball13For } from "../../../src/lib/arcade/pinball4";
import { SimRun } from "../plays-lib/simrun";
import type { GuidePlay } from "../record";

const FP = 256;
/** A thumb at rest on the right half, as shares of the play region. */
const THUMB = [0.8, 0.82474] as const;
/** The tick the right flipper goes up and stays up, to catch the ball, and the ticks from letting go to the flip. */
const CATCH = 1296;
const ROLL = 37;

interface DemoLog {
  clips: { from: number; touches: [0 | 1 | 2, number, number, number][] }[];
  runs: string[];
}

/** The demo's own round, touch for touch, up to its second ball in play; then the ball is caught on the right flipper and aimed. */
export default (async (d, notes) => {
  const { seed } = d.puzzle as { seed: number };
  const demo = (JSON.parse(readFileSync("scripts/fixtures/staged-demos/pinball.json", "utf8")) as { log: DemoLog }).log;
  const events = new Map(
    demo.runs[0]!.split("|")[2]!.split(",").map((e) => {
      const [t, k, a, b, c, z] = e.split(":").map(Number) as [number, number, number, number, number, number];
      return [t, { t, k, a, b, c, d: z } satisfies ArcadeInputEvent] as const;
    }),
  );
  const touches = new Map<number, [0 | 1 | 2, number, number][]>();
  for (const c of demo.clips)
    for (const [kind, ms, x, y] of c.touches) {
      const t = c.from + Math.round((ms * 60) / 1000);
      touches.set(t, [...(touches.get(t) ?? []), [kind, x, y]]);
    }
  const game = pinball13For(null);
  const run = new SimRun(game.init(seed), [] as ArcadeInputEvent[], game as never, 0);
  const to = (tick: number) => {
    while (run.s.tick < tick) {
      for (const t of touches.get(run.s.tick) ?? []) run.touch(...t);
      run.step(events.get(run.s.tick) ?? null);
    }
  };
  const want = (what: string, ok: boolean) => {
    const c = run.s.call!;
    d.log(what, `tick ${run.s.tick} ball ${Math.round(run.s.x / FP)},${Math.round(run.s.y / FP)} skills ${run.s.skills} lit ${c.lit} called ${c.called} combinations ${c.lr + c.rl}`);
    if (!ok) throw new Error(`off the plan: ${what}`);
  };
  const flip = (a: number) => {
    run.touch(a ? 0 : 2, ...THUMB);
    run.step({ t: run.s.tick, k: PIN_INPUT_FLIPPERS, a, b: 0, c: 0, d: 0 });
  };

  to(67);
  run.start("launch");
  to(405);
  run.end();
  want("the letter", run.s.skills === 1);
  to(490);
  run.start("flip");
  to(652);
  run.end();
  run.start("ramp");
  to(840);
  run.end();
  want("the lit ramp", run.s.call!.called === 1);
  to(CATCH - 40);
  run.start("catch");
  to(CATCH);
  flip(PIN_RIGHT);
  let still = 0;
  for (let n = 0; n < 420 && still < 10; n++) {
    const { x, y } = run.s;
    run.step(null);
    still = Math.abs(run.s.x - x) + Math.abs(run.s.y - y) < 60 && run.s.y > 600 * FP ? still + 1 : 0;
  }
  want("the ball at rest on the flipper", still === 10 && run.s.call!.lit === 1);
  notes.ball = [run.s.x / FP - 16, run.s.y / FP - 16, 32, 32];
  flip(0);
  for (let n = 0; n < ROLL; n++) run.step(null);
  want("rolled half way down", run.s.live === 1);
  notes.half = [run.s.x / FP - 16, run.s.y / FP - 16, 32, 32];
  flip(PIN_RIGHT);
  for (let n = 0; n < 12; n++) run.step(null);
  flip(0);
  for (let n = 0; n < 76; n++) run.step(null);
  run.end();
  want("the other ramp, in time", run.s.call!.called === 2 && run.s.call!.rl === 1);
  return (log) => run.into(log, seed);
}) satisfies GuidePlay;
