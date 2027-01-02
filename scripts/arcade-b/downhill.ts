/** Downhill, downhillRev 4: the clean run (26 Dec 2026, docs/arcade-standard/downhill.md). */
import { MAX_INPUT_EVENTS } from "../../src/lib/arcade/engine";
import {
  DH2_LINK_GATES, DH3_W, DH4_CLEAN_MAX, DH4_COURSE_MAX, DH4_GLIDES, DH4_LENGTH, DH4_MISS_TICKS, DH4_OPEN_GATES, DH4_PITCHES, DH4_RUN_TICKS, DH4_TIME_GAP, DH4_TIME_MAX, DH4_UNFINISHED_MAX, DH_CHECKPOINT_INTERVAL,
  DH_CHECKPOINT_KEYS, DH_INPUT_LEAN, DOWNHILL_LEVELS_V3, DOWNHILL_LEVELS_V4, DOWNHILL_REV_V4, DOWNHILL_STD_SPEC_V4, downhillCheckpoint, downhillClean, downhillGameFor, downhillGateClean, downhillInit, downhillPlanV4, downhillPoles, downhillScore,
  downhillSplitGates, downhillStdParts, downhillStep, downhillTime, downhillWorld, type DownhillState,
} from "../../src/lib/arcade/downhill";
import { dvHill } from "../../src/lib/arcade/downhillView";
import * as dealt from "../../src/lib/duel/downhillDealV4.server";
import { DOWNHILL4_TIME_MS, type PuzzleData } from "../../src/lib/duel/types";
import { downhillOracleEvents, downhillSharpestGates, downhillShortcutSaving, ORACLE_MOVES } from "../downhill-oracle";
import { LEVELS, type GameplayProof } from "../sports-gameplay/proof";

const part = (s: DownhillState, key: string) => downhillStdParts(s)!.find((p) => p.key === key)!.points;

export const proof: GameplayProof = {
  type: "downhill",
  field: "downhillRev",
  rev: DOWNHILL_REV_V4,
  // Newer since 31 Dec 2026: downhillRev 5, the race (scripts/downhill-race/proof.ts).
  laterPin: "downhillPreRace",
  laterLevels: true,
  spec: DOWNHILL_STD_SPEC_V4,
  game: (level) => downhillGameFor(level, DOWNHILL_REV_V4),
  checkpoint: downhillCheckpoint,
  keys: DH_CHECKPOINT_KEYS,
  interval: DH_CHECKPOINT_INTERVAL,
  parts: downhillStdParts,
  puzzle: (level, seed) => ({ type: "downhill", seed, downhillRev: DOWNHILL_REV_V4, ...(level === "normal" ? {} : { level }), timeLimitMs: DOWNHILL4_TIME_MS }) as PuzzleData,
  oracle: (level, seed) => {
    // It plans every 4 ticks; where one of its lines brushes a pole, it plans a little sooner or later.
    for (const every of [4, 5, 3])
      for (const moves of ORACLE_MOVES.slice(0, 3)) {
        const run = downhillOracleEvents(seed, level, every, moves, DOWNHILL_REV_V4);
        if (downhillScore(run.state) === 200) return run.events;
      }
    // One Expert course (seed 1724429715) goes clean only with no push and no tuck: tried last, so no other course's run changes.
    for (const every of [4, 5, 3]) {
      const run = downhillOracleEvents(seed, level, every, ORACLE_MOVES[3]!, DOWNHILL_REV_V4);
      if (downhillScore(run.state) === 200) return run.events;
    }
    return null;
  },
  seeds: (level) => dealt.DOWNHILL4_DEAL[level],
  dealFile: "src/lib/duel/downhillDealV4.server.ts",
  dealName: "downhill4",
  candidates: 60,
  levels: DOWNHILL_LEVELS_V4,
  rules(ok) {
    const w = downhillWorld(DOWNHILL_REV_V4);
    ok(w.runTicks === DH4_RUN_TICKS && DH4_RUN_TICKS === 4500 && DOWNHILL4_TIME_MS === 78_000 && DH4_LENGTH === 21000 && w.fenceR - w.fenceL === downhillWorld(3).fenceR - downhillWorld(3).fenceL && DH3_W === 600, "1,050 m long, 30 m wide, on a 75 s clock");
    ok(DH4_COURSE_MAX === 100 && DH4_CLEAN_MAX === 60 && DH4_TIME_MAX === 40, "the course 100, the clean gates 60, the time 40");
    for (const level of LEVELS) {
      const lv = DOWNHILL_LEVELS_V4[level];
      let shape = true;
      let inside = true;
      let drop = true;
      const orders = new Set<string>();
      let onPitch = 0;
      for (const seed of dealt.DOWNHILL4_DEAL[level]) {
        const p = downhillPlanV4(seed, level);
        if (p.gates.length !== lv.gates || p.gold.length !== 0 || p.finish !== DH4_LENGTH || p.gates.some((g, i) => i > 0 && g.y <= p.gates[i - 1]!.y)) shape = false;
        if (p.gates.some((g) => downhillPoles(lv, g).some((x) => x >> 8 < w.fenceL || x >> 8 > w.fenceR))) inside = false;
        const fall = dvHill(p).y(0) - dvHill(p).y(DH4_LENGTH / 20);
        if (Math.abs(fall - 433) > 5 || p.hill!.some((h) => h.g < Math.min(...DH4_GLIDES) || h.g > Math.max(...DH4_PITCHES))) drop = false;
        const steep = p.hill!.filter((_, i) => i % 2 === 0).map((h) => h.g);
        orders.add(steep.join());
        if (steep[0]! > steep[1]!) onPitch++;
      }
      ok(shape, `${level}: ${lv.gates} gates in order down every dealt course, no gold flags, the finish at 1,050 m`);
      ok(inside, `${level}: every gate's poles stand inside the fences`);
      ok(drop, `${level}: every dealt hill falls 433 m, on slopes from 15° to 35°`);
      ok(orders.size >= 20 && onPitch > 10 && onPitch < dealt.DOWNHILL4_DEAL[level].length - 10, `${level}: ${orders.size} different hills dealt, ${onPitch} of ${dealt.DOWNHILL4_DEAL[level].length} opening on a pitch and the rest on a glide`);
    }
    const spread = LEVELS.map((l) => DOWNHILL_LEVELS_V4[l]);
    ok(spread.every((l, i) => i === 0 || (l.gates > spread[i - 1]!.gates && l.gateW < spread[i - 1]!.gateW && l.links > spread[i - 1]!.links)), "each level has more gates, narrower gates and more linked turns than the one before");
    ok(spread.every((l) => l.gates - 2 >= l.links * DH2_LINK_GATES + l.opens * DH4_OPEN_GATES && l.opens === 2), "two open stretches at every level, and room for every run");
    ok(LEVELS.every((l) => (["gateW", "swing", "spacing", "linkSpacing", "linkSwing", "grav", "top", "lat", "turn", "carve", "push", "tuckTop", "tuckTurn"] as const).every((k) => JSON.stringify(DOWNHILL_LEVELS_V4[l][k]) === JSON.stringify(DOWNHILL_LEVELS_V3[l][k]))), "the skis, the gates' widths and their rhythm are downhillRev 3's");
    ok(JSON.stringify(LEVELS.map((l) => downhillSplitGates(DOWNHILL_LEVELS_V4[l].gates))) === JSON.stringify([[8, 16], [10, 20], [11, 22], [12, 24]]), "the splits are at thirds of each level's gates");

    // Built finishes: each part on its own.
    const seed = dealt.DOWNHILL4_DEAL.normal[0]!;
    const start = downhillInit(seed, "normal", DOWNHILL_REV_V4);
    const total = start.plan.gates.length;
    const mask = (from: number, to: number) => {
      let m = 0;
      for (let i = from; i < to; i++) m |= 1 << i;
      return m;
    };
    /** Every gate from `missed` on passed. */
    const gates = (missed: number, next = total) => ({ next, missed, passed: next - missed, gmask: mask(Math.min(30, missed), Math.min(30, next)), gmaskHi: 0 });
    const done = (tick: number, missed: number): DownhillState => ({ ...start, tick, endTick: tick, ended: 1, acted: 1, ...gates(missed), py: start.plan.finish * 256 });
    const par = start.plan.par;
    ok(total === 30 && downhillScore(done(par, 0)) === 200 && downhillScore(done(par + 30, 0)) === 199 && downhillScore(done(par + 60, 0)) === 198, "a clean finish at par is 200, and each second after it takes 2");
    ok(downhillScore(done(par - 600, 3)) === 194 && downhillScore({ ...done(par - 600, 0), pmask: 0b111, poles: 3 }) === 194, "under par, three gates missed or clipped still cost 6: a clean gate is 2 on Normal");
    ok(downhillTime(done(par - DH4_MISS_TICKS, 1)) === par && DH4_MISS_TICKS === 120 && downhillScore(done(par, 1)) === 194, "a missed gate adds two seconds as well, so past par it costs 6");
    ok(part(done(par + DH4_TIME_GAP, 0), "time") === 0 && part(done(par + DH4_TIME_GAP - 60, 0), "time") > 0 && downhillScore(done(par + DH4_TIME_GAP + 300, 0)) === 160 && downhillScore(done(par + DH4_TIME_GAP, total)) === 100, "the time points are gone 20 s after par, a slow clean finish is 160 and any finish at least 100");
    const far = (share: number, missed = 0): DownhillState => ({ ...start, tick: DH4_RUN_TICKS, endTick: DH4_RUN_TICKS, ended: 2, acted: 1, ...gates(missed, Math.floor(total * share)), py: Math.floor(start.plan.finish * share) * 256 });
    ok(part(far(0.999), "core") <= DH4_UNFINISHED_MAX && part(far(0.5), "core") === 49 && part(far(0.5), "clean") === 30 && part(far(0.9), "time") === 0, "short of the finish: how far down, 99 at the most, and the clean gates already taken");
    ok(downhillStdParts(far(0.5, 5))!.find((p) => p.key === "clean")!.detail === "10 of 30", "the clean gates are named out of the whole course");

    // Leaving a gate out never pays: it loses points for a finisher under par, and the place in the room (which goes by the time).
    for (const level of LEVELS) {
      const n = DOWNHILL_LEVELS_V4[level].gates;
      ok(Array.from({ length: n }, (_, i) => Math.floor((DH4_CLEAN_MAX * (i + 1)) / n) - Math.floor((DH4_CLEAN_MAX * i) / n)).every((d) => d >= 1), `${level}: every one of the ${n} gates is worth at least a point, whatever the time`);
      const run = downhillOracleEvents(dealt.DOWNHILL4_DEAL[level][0]!, level, 4, ORACLE_MOVES[0]!, DOWNHILL_REV_V4);
      const sharp = downhillSharpestGates(run.state, 2);
      const saved = sharp.map((g) => downhillShortcutSaving(run.at(g - 3), g, [3, 4]));
      const most = Math.max(...saved.filter(Number.isFinite));
      ok(Number.isFinite(most) && most < DH4_MISS_TICKS, `${level}: cutting the sharpest gates saves ${(most / 60).toFixed(1)} s at most, less than the 2 s it costs`);
    }

    // A real run: every gate clean on its own tick, the parts live from the first gate, two splits and a log a phone can send.
    const run = downhillOracleEvents(seed, "normal", 4, ORACLE_MOVES[0]!, DOWNHILL_REV_V4);
    ok(run.state.plan.gates.every((_, i) => downhillGateClean(run.state, i)) && downhillClean(run.state) === total, `all ${total} gates are clean on the flawless run`);
    ok(downhillClean(run.at(1)) === 1 && part(run.at(1), "clean") === 2, "the first clean gate pays its 2 as it is crossed");
    ok(run.state.splits!.length === 2 && run.state.splits![0]! < run.state.splits![1]! && run.state.splits![1]! < downhillTime(run.state), "two splits, in order, before the finish");
    ok(run.events.length < MAX_INPUT_EVENTS, `the flawless run's log is ${run.events.length} of ${MAX_INPUT_EVENTS} entries`);
    // Standing straight and touching nothing after one lean never beats a run that turns.
    let s = downhillStep(start, { t: 1, k: DH_INPUT_LEAN, a: 0, b: 0, c: 0, d: 0 });
    while (!s.ended) s = downhillStep(s, null);
    ok(downhillClean(s) < total / 2 && downhillScore(s) < 160, `straight down with no turns takes ${downhillClean(s)} gates clean and scores ${downhillScore(s)}`);
    // Neither the push nor the tuck is spare: a clean run standing up with neither is past par.
    const plain = downhillOracleEvents(seed, "normal", 4, ORACLE_MOVES[3]!, DOWNHILL_REV_V4).state;
    ok(plain.ended === 1 && downhillTime(plain) > par && downhillScore(plain) < 200, `a clean run with no push and no tuck is ${((downhillTime(plain) - par) / 60).toFixed(1)} s past par and scores ${downhillScore(plain)}`);
  },
};
