/**
 * arcade-standard-check's entry for `onebolt` (One Bolt, boltRev 1, Action, Dec 2026; docs/arcade-standard/onebolt.md):
 * born on the standard. Perfect runs are the prover's logs on Normal's own deal seeds through the server replay. The core
 * is the robots blown up on a straight line (the best line in the hall you are on counts); First bolt 40 is a share for
 * each hall cleared with its first bolt; Speed 30 needs every hall, full by par.
 */
import { ONEBOLT2_STD_SPEC } from "../../src/lib/arcade/onebolt";
import { feelPerfect } from "../feel-standard";
import { OB_RUN_TICKS, ONEBOLT_LEVELS, ONEBOLT_STD_SPEC, oneboltGameFor, oneboltInit, oneboltStdParts, type ObState } from "../../src/lib/arcade/onebolt";
import { ONEBOLT_DEALS } from "../../src/lib/duel/oneboltDeal.server";
import { proveRun } from "../onebolt-lib";
import type { StdEntry } from "./entry";

const rec = (s: ObState) => Object.fromEntries((oneboltStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: ObState) => Object.fromEntries((oneboltStdParts(s) ?? []).map((p) => [p.key, p.max]));
const game = oneboltGameFor("normal", 2);
const over = (seed: number): ObState => ({ ...oneboltInit(seed, "normal", 2), tick: OB_RUN_TICKS, ended: 3, endTick: OB_RUN_TICKS, acted: 1 });
const TOTAL = ONEBOLT_LEVELS.normal.halls.reduce((a, b) => a + b, 0);

export const entry: StdEntry = {
  type: "onebolt",
  field: "boltRev",
  rev: 2,
  parts: ONEBOLT2_STD_SPEC.parts,
  spec: ONEBOLT2_STD_SPEC,
  perfect: () => feelPerfect("onebolt", 2, "onebolt2"),
  played: () => [
    { label: "a launch, then the buzzer with nothing wired", score: game.score(over(4)), want: 1 },
    { label: "every bolt lost with nothing wired", score: game.score({ ...oneboltInit(4, "normal", 2), tick: 900, ended: 2, endTick: 900, spare: 0, acted: 1 }), want: 1 },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: game.score(oneboltInit(12, "normal", 2)) },
    { label: "no input, the buzzer", score: game.score({ ...over(12), acted: 0 }) },
  ],
  help: { terms: ["robot", "hall", "first bolt"] },
  core: { fullAt: TOTAL, at: (blown) => ({ ...over(3), blown }), parts: oneboltStdParts },
  older: () => oneboltStdParts({ ...oneboltInit(5, "normal"), rev: 0, acted: 1 }) === null,
  extra(ok) {
    const s = over(5);
    const part = (st: ObState, key: string) => oneboltStdParts(st)!.find((p) => p.key === key)!.points;
    const halls = s.halls.length;
    ok(part({ ...s, first: 1 }, "first") === Math.trunc(40 / halls) && part({ ...s, first: halls }, "first") === 40, "onebolt: First bolt a share of 40 for each hall");
    ok(part({ ...s, best: 3 }, "core") === Math.trunc((130 * 3) / TOTAL), "onebolt: the best line in the hall you are on counts towards Robots");
    ok(part({ ...s, ended: 1, endTick: s.lv.par }, "speed") === 30 && part({ ...s, ended: 1, endTick: OB_RUN_TICKS }, "speed") === 0, "onebolt: Speed 30 by par, 0 at the buzzer");
    ok(part({ ...s, endTick: s.lv.par }, "speed") === 0 && part({ ...s, ended: 2, endTick: 600 }, "speed") === 0, "onebolt: no Speed with halls left");
  },
};
