/**
 * arcade-standard-check's entry for `puckrush` (Puck Rush, puckRev 3, Sports; docs/arcade-standard/puckrush.md): perfect
 * runs are the oracle's proved shots through the server's replay at every level; the core is goals on a straight line,
 * 150 at the level's target (10 at Normal); accuracy 30 on the share of shots that scored times the share of the target
 * reached; speed 20 for a win by 3 s a goal. puckRev 1's parts are held here too (puckrush-check proves its runs).
 */
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import { PR_LEVEL_ORDER, prInit, puckRushGameFor, puckRushStdParts, type PrState } from "../../src/lib/arcade/puckrush";
import { puckRushOracleRun } from "../puckrush-oracle";
import type { StdEntry } from "./entry";

const spec = ARCADE_STANDARD.puckrush!.spec!;
const rec = (s: PrState) => Object.fromEntries((puckRushStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: PrState) => Object.fromEntries((puckRushStdParts(s) ?? []).map((p) => [p.key, p.max]));
/** A run with `goals` goals of `shots` shots, `beats` past the read, ended at the buzzer (no speed). */
const run = (goals: number, shots: number, beats = 0, rev = 3): PrState => ({ ...prInit(1, "normal", rev), acted: 1, ended: 2, endTick: 3600, goals, shots, beats });

export const entry: StdEntry = {
  type: "puckrush",
  field: "puckRev",
  rev: 3,
  parts: spec.parts,
  spec,
  liveSpec: true,
  before: 2,
  perfect: () =>
    PR_LEVEL_ORDER.flatMap((level) =>
      [1, 77, 123456789].map((seed) => {
        const r = puckRushOracleRun(seed, level, 3).result;
        return { label: `${level} seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [{ label: "five shots, no goal, at the buzzer", score: puckRushGameFor("normal", 3).score(run(0, 5)), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: puckRushGameFor("normal", 3).score(prInit(12, "normal", 3)) }],
  help: { terms: ["goals", "shots", "reach the target"] },
  core: { fullAt: 10, at: (v: number) => run(v, Math.max(1, v) * 1000), parts: puckRushStdParts },
  extra(ok) {
    const p = (s: PrState) => rec(s);
    ok(p(run(3, 3, 3)).core === 45 && p(run(10, 10, 10)).core === 150, "puckrush: 15 a goal at Normal, 150 at the target");
    ok(!("beat" in p(run(10, 10, 10))) && puckRushGameFor("normal", 3).score(run(5, 5, 5)) === puckRushGameFor("normal", 3).score(run(5, 5, 0)), "puckrush: nothing for beating the read");
    ok(p(run(5, 10)).accuracy === 7 && p(run(5, 5)).accuracy === 15 && p(run(10, 10)).accuracy === 30, "puckrush: accuracy on the share of shots that scored times the share of the target");
    ok(p(run(10, 10)).speed === 0, "puckrush: no speed at the buzzer");
    ok(p({ ...run(10, 10), ended: 1, endTick: 1800 }).speed === 20, "puckrush: full speed for a win by 3 s a goal");
    // puckRev 1 scores as it did.
    const old = (s: PrState) => rec(s);
    ok(old(run(3, 3, 3, 1)).beat === 15 && old(run(10, 10, 10, 1)).beat === 40, "puckrush: puckRev 1: beat the read 5 a goal, held to 40");
    ok(old(run(5, 10, 0, 1)).accuracy === 7 && old(run(5, 5, 0, 1)).accuracy === 15, "puckrush: puckRev 1: accuracy on the share of shots that scored");
    ok(old({ ...run(10, 10, 0, 1), ended: 1, endTick: 1500 }).speed === 25 && old(run(10, 10, 0, 1)).speed === 0, "puckrush: puckRev 1: full speed for a win by 2.5 s a goal, none at the buzzer");
  },
};
