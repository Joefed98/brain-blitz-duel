import { readFileSync } from "node:fs";

import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import { CT_INPUT_TURN } from "../../../src/lib/arcade/circuit";
import { c3Game, type C3State } from "../../../src/lib/arcade/circuit3";
import { SimRun } from "../plays-lib/simrun";
import type { GuidePlay } from "../record";

/** The demo's own round, tap for tap, with a finger on every tap: its first loop goes round a tile, its second round none. */
export default (async (d, notes) => {
  const { seed } = d.puzzle as { seed: number };
  const demo = (JSON.parse(readFileSync("scripts/fixtures/staged-demos/circuit.json", "utf8")) as { log: { w: number; h: number; runs: string[]; clips: { touches: number[][] }[] } }).log;
  // Where a tile is, from the demo's touches on (3, 0) and (4, 3).
  const taps = demo.clips[0]!.touches.filter((t) => t[0] === 0) as [number, number, number, number][];
  const [, , ax, ay] = taps[0]!;
  const [, , bx, by] = taps[4]!;
  const [w, h] = [bx - ax, (by - ay) / 3];
  const at = (x: number, y: number) => [ax + (x - 3) * w, ay + y * h] as const;
  const box = (x: number, y: number) => [(at(x, y)[0] - w / 2) * demo.w, (at(x, y)[1] - h / 2) * demo.h, w * demo.w, h * demo.h] as [number, number, number, number];
  const events = new Map(
    demo.runs[0]!.split("|")[2]!.split(",").map((e) => {
      const [t, k, a, b, c, z] = e.split(":").map(Number) as [number, number, number, number, number, number];
      return [t, { t, k, a, b, c, d: z } satisfies ArcadeInputEvent] as const;
    }),
  );
  const game = c3Game("normal");
  const run = new SimRun(game.init(seed) as C3State, [] as ArcadeInputEvent[], game as never, 0);
  let down: { x: number; y: number; until: number } | null = null;
  let inside: number[] = [];
  const to = (tick: number) => {
    while (run.s.tick < tick) {
      const e = events.get(run.s.tick);
      if (down && run.s.tick >= down.until) {
        run.touch(2, down.x, down.y);
        down = null;
      }
      if (e?.k === CT_INPUT_TURN) {
        const [x, y] = at(e.a, e.b);
        run.touch(0, x, y);
        down = { x, y, until: run.s.tick + 6 };
      }
      run.step(e ?? null);
      for (const x of run.s.events) if (x.kind === "loop") inside = (x as unknown as { inside: number[] }).inside;
    }
  };
  const want = (what: string, ok: boolean) => {
    d.log(what, `tick ${run.s.tick}, loops ${run.s.loops}, best ${run.s.bestLoop}`);
    if (!ok) throw new Error(`off the plan: ${what}`);
  };
  to(60);
  run.start("turn");
  to(262);
  run.end();
  to(470);
  run.start("split");
  to(700);
  run.end();
  want("split in two", run.s.split !== null);
  run.start("big loop");
  to(1040);
  run.end();
  want("the big loop goes round one tile", run.s.loops === 1 && inside.join() === "16" && run.s.bestLoop === 12);
  notes.inside = box(16 % 6, Math.trunc(16 / 6));
  notes.crossing = box(3, 1);
  to(1440);
  run.start("goal");
  to(1660);
  run.end();
  want("a second loop", run.s.loops === 2);
  return (log) => run.into(log, seed);
}) satisfies GuidePlay;
