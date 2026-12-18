/**
 * arcade-standard-check's entry for `puckrush` (Puck Rush, puckRev 1, Sports; docs/arcade-standard/puckrush.md): born
 * on the standard. Perfect runs are the oracle's proved shots through the server's replay at every level; the core is
 * goals on a straight line, full at the level's target (10 at Normal); beat the read 5 a goal up to 8; speed 25 for a
 * win by 2.5 s a goal; accuracy 15 on the share of shots that scored.
 */
import { ARCADE_STANDARD } from "../../src/lib/arcade/standard";
import { PR_LEVEL_ORDER, prInit, puckRushGameFor, puckRushStdParts, type PrState } from "../../src/lib/arcade/puckrush";
import { puckRushOracleRun } from "../puckrush-oracle";
import type { StdEntry } from "./entry";

const spec = ARCADE_STANDARD.puckrush!.spec!;
const rec = (s: PrState) => Object.fromEntries((puckRushStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: PrState) => Object.fromEntries((puckRushStdParts(s) ?? []).map((p) => [p.key, p.max]));
/** A run with `goals` goals of `shots` shots, `beats` past the read, ended at the buzzer (no speed). */
const run = (goals: number, shots: number, beats = 0): PrState => ({ ...prInit(1), acted: 1, ended: 2, endTick: 3600, goals, shots, beats });

export const entry: StdEntry = {
  type: "puckrush",
  field: "puckRev",
  rev: 1,
  parts: spec.parts,
  spec,
  liveSpec: true,
  perfect: () =>
    PR_LEVEL_ORDER.flatMap((level) =>
      [1, 77, 123456789].map((seed) => {
        const r = puckRushOracleRun(seed, level).result;
        return { label: `${level} seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [{ label: "five shots, no goal, at the buzzer", score: puckRushGameFor("normal").score(run(0, 5)), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: puckRushGameFor("normal").score(prInit(12)) }],
  help: { terms: ["bank", "curl", "far side"] },
  core: { fullAt: 10, at: (v: number) => run(v, Math.max(1, v) * 1000), parts: puckRushStdParts },
  extra(ok) {
    const p = (s: PrState) => rec(s);
    ok(p(run(3, 3, 3)).beat === 15 && p(run(10, 10, 10)).beat === 40, "puckrush: beat the read 5 a goal, held to 40");
    ok(p(run(5, 10)).accuracy === 7 && p(run(5, 5)).accuracy === 15, "puckrush: accuracy on the share of shots that scored");
    ok(p(run(10, 10)).speed === 0, "puckrush: no speed at the buzzer");
    ok(p({ ...run(10, 10), ended: 1, endTick: 1500 }).speed === 25, "puckrush: full speed for a win by 2.5 s a goal");
  },
};
