/** Downhill, downhillRev 3: the long mountain (23 Dec 2026, docs/gameplay/games/downhill.md). */
import { MAX_INPUT_EVENTS } from "../../src/lib/arcade/engine";
import {
  DH3_GLIDES, DH3_LENGTH, DH3_MISS_TICKS, DH3_PITCHES, DH3_RUN_TICKS, DH3_TIME_GAP, DH3_TUCK_LEAN, DH3_W, DH_CHECKPOINT_INTERVAL, DH_CHECKPOINT_KEYS, DH_INPUT_ACT, DH_INPUT_LEAN, DH_TUCK, DOWNHILL_LEVELS_V3,
  DOWNHILL_REV_V3, DOWNHILL_STD_SPEC_V3, downhillCheckpoint, downhillGameFor, downhillGatePassed, downhillInit, downhillPlanV3, downhillPoles, downhillScore, downhillSlopeAt, downhillSplitGates, downhillStdParts, downhillStep,
  downhillTime, downhillWorld, type DownhillState,
} from "../../src/lib/arcade/downhill";
import { dvHill } from "../../src/lib/arcade/downhillView";
import * as dealt from "../../src/lib/duel/downhillDealV3.server";
import { DOWNHILL3_TIME_MS, type PuzzleData } from "../../src/lib/duel/types";
import { downhillOracleEvents, ORACLE_MOVES } from "../downhill-oracle";
import { LEVELS, type GameplayProof } from "../sports-gameplay/proof";

const part = (s: DownhillState, key: string) => downhillStdParts(s)!.find((p) => p.key === key)!.points;
const ev = (t: number, k: number, a: number) => ({ t, k, a, b: 0, c: 0, d: 0 });

export const proof: GameplayProof = {
  type: "downhill",
  field: "downhillRev",
  rev: DOWNHILL_REV_V3,
  laterPin: "arcadePreB",
  spec: DOWNHILL_STD_SPEC_V3,
  game: (level) => downhillGameFor(level, DOWNHILL_REV_V3),
  checkpoint: downhillCheckpoint,
  keys: DH_CHECKPOINT_KEYS,
  interval: DH_CHECKPOINT_INTERVAL,
  parts: downhillStdParts,
  puzzle: (level, seed) => ({ type: "downhill", seed, downhillRev: DOWNHILL_REV_V3, ...(level === "normal" ? {} : { level }), timeLimitMs: DOWNHILL3_TIME_MS }) as PuzzleData,
  oracle: (level, seed) => {
    for (const moves of ORACLE_MOVES) {
      const run = downhillOracleEvents(seed, level, 4, moves, DOWNHILL_REV_V3);
      if (downhillScore(run.state) === 200) return run.events;
    }
    return null;
  },
  seeds: (level) => dealt.DOWNHILL3_DEAL[level],
  dealFile: "src/lib/duel/downhillDealV3.server.ts",
  dealName: "downhill3",
  candidates: 60,
  levels: DOWNHILL_LEVELS_V3,
  rules(ok) {
    const w = downhillWorld(DOWNHILL_REV_V3);
    ok(w.runTicks === DH3_RUN_TICKS && DH3_RUN_TICKS === 7200 && DOWNHILL3_TIME_MS === 123_000 && DH3_LENGTH === 34000 && DH3_W === 600, "1,700 m long, 30 m wide, on a 120 s clock");
    for (const level of LEVELS) {
      const lv = DOWNHILL_LEVELS_V3[level];
      let shape = true;
      let inside = true;
      let drop = true;
      for (const seed of dealt.DOWNHILL3_DEAL[level]) {
        const p = downhillPlanV3(seed, level);
        if (p.gates.length !== lv.gates || p.gold.length !== 0 || p.finish !== DH3_LENGTH || p.gates.some((g, i) => i > 0 && g.y <= p.gates[i - 1]!.y)) shape = false;
        if (p.gates.some((g) => downhillPoles(lv, g).some((x) => x >> 8 < w.fenceL || x >> 8 > w.fenceR))) inside = false;
        const fall = dvHill(p).y(0) - dvHill(p).y(DH3_LENGTH / 20);
        if (Math.abs(fall - 700) > 5 || p.hill!.some((h) => h.g < Math.min(...DH3_GLIDES) || h.g > Math.max(...DH3_PITCHES))) drop = false;
      }
      ok(shape, `${level}: ${lv.gates} gates in order down every dealt course, no gold flags, the finish at 1,700 m`);
      ok(inside, `${level}: every gate's poles stand inside the fences`);
      ok(drop, `${level}: every dealt hill falls 700 m, on slopes from 15° to 35°`);
    }
    const spread = LEVELS.map((l) => DOWNHILL_LEVELS_V3[l]);
    ok(spread.every((l, i) => i === 0 || (l.gates > spread[i - 1]!.gates && l.gateW < spread[i - 1]!.gateW && l.links > spread[i - 1]!.links)), "each level has more gates, narrower gates and more linked turns than the one before");
    ok(JSON.stringify(LEVELS.map((l) => downhillSplitGates(DOWNHILL_LEVELS_V3[l].gates))) === JSON.stringify([[13, 26], [16, 32], [18, 36], [20, 40]]), "the splits are at thirds of each level's gates");

    // Built finishes: the time is the run's plus two seconds a missed gate, and fades over 25 s.
    const seed = dealt.DOWNHILL3_DEAL.normal[0]!;
    const start = downhillInit(seed, "normal", DOWNHILL_REV_V3);
    const total = start.plan.gates.length;
    const done = (tick: number, missed: number): DownhillState => ({ ...start, tick, endTick: tick, ended: 1, acted: 1, missed, passed: total - missed, py: start.plan.finish * 256 });
    const par = start.plan.par;
    ok(downhillScore(done(par, 0)) === 200 && downhillScore(done(par + 30, 0)) === 199 && downhillScore(done(par + 60, 0)) === 198, "a finish at par is 200, and each second after it takes 2");
    ok(downhillTime(done(par - DH3_MISS_TICKS, 1)) === par && DH3_MISS_TICKS === 120 && downhillScore(done(par, 1)) === 196, "a missed gate adds two seconds, and nothing else");
    ok(part(done(par + DH3_TIME_GAP, 0), "time") === 0 && part(done(par + DH3_TIME_GAP - 60, 0), "time") > 0 && downhillScore(done(par + DH3_TIME_GAP + 900, 9)) === 150, "the time points are gone 25 s after par, and any finish is at least 150");
    const far = (share: number): DownhillState => ({ ...start, tick: DH3_RUN_TICKS, endTick: DH3_RUN_TICKS, ended: 2, acted: 1, py: Math.floor(start.plan.finish * share) * 256 });
    ok(downhillScore(far(0.999)) <= 149 && downhillScore(far(0.5)) === 74 && part(far(0.9), "time") === 0, "short of the finish the score is how far down, 149 at the most");

    // Steepness is speed: let run straight, he goes faster on the steepest pitch than on any glide.
    let s = start;
    const byslope: Record<string, number> = {};
    while (!s.ended) {
      s = downhillStep(s, null);
      const g = downhillSlopeAt(s.plan.hill!, s.py >> 8);
      byslope[g] = Math.max(byslope[g] ?? 0, s.vy);
    }
    ok(byslope[700]! > byslope[268]! * 1.3, `standing straight he runs ${(byslope[700]! / 256 / 20 * 60 * 3.6).toFixed(0)} km/h down the 35° pitch and ${(byslope[268]! / 256 / 20 * 60 * 3.6).toFixed(0)} on a 15° glide`);

    // A small lean keeps the tuck; a hard one stands him up, and a tuck asked for while leaning hard is not taken.
    let t = downhillStep(start, ev(1, DH_INPUT_ACT, DH_TUCK));
    ok(t.tuck === 1 && t.acted === 1, "a tuck counts from its own tick");
    t = downhillStep(t, ev(2, DH_INPUT_LEAN, DH3_TUCK_LEAN));
    ok(t.tuck === 1 && t.lean === DH3_TUCK_LEAN, `a lean of ${DH3_TUCK_LEAN} keeps the tuck`);
    t = downhillStep(t, ev(3, DH_INPUT_LEAN, -DH3_TUCK_LEAN - 1));
    ok(t.tuck === 0, "one more stands him up");
    ok(downhillStep(t, ev(4, DH_INPUT_ACT, DH_TUCK)).tuck === 0, "and he cannot fold while he leans that hard");

    // A real run: every gate's mark (past the first 30 too), two splits in order, and a log a phone can send.
    const run = downhillOracleEvents(seed, "normal", 4, ORACLE_MOVES[0]!, DOWNHILL_REV_V3);
    ok(run.state.plan.gates.every((_, i) => downhillGatePassed(run.state, i)) && run.state.passed === total, `all ${total} gates are marked passed on the flawless run`);
    ok(run.state.splits!.length === 2 && run.state.splits![0]! < run.state.splits![1]! && run.state.splits![1]! < downhillTime(run.state), "two splits, in order, before the finish");
    ok(run.events.length < MAX_INPUT_EVENTS, `the flawless run's log is ${run.events.length} of ${MAX_INPUT_EVENTS} entries`);
  },
};
