/**
 * arcade-standard-check's entry for `reactor` (The Reactor, reactorRev 1, 19 Dec 2026; Action; docs/arcade-standard/reactor.md):
 * born on the standard. Output 100 (power in its band a tick, ×2 in the overdrive stripe; full at 4,800 units) +
 * Systems 60 (an equal share for each of the level's 3, 4, 5 or 6 systems, each full at 2,880 ticks in band) +
 * Alarms 25 (alarms cleared first try, on a straight line over the level's alarms) + No meltdown 15 = 200.
 *
 * Perfect runs: every level's reference run (the in-sim witness the deal is kept for) on a spread of seeds, played as a
 * phone would and sent through the server's replay; each must score exactly 200. That is `entryV1` now.
 *
 * `entry` is reactorRev 3's (the gold stripe as a bet, 26 Dec 2026), on its own proved seeds. `entryV2` is reactorRev 2's (Peak
 * Demand, 22 Dec 2026; reactor3-check still runs it): the same four maximums, output doubled only in Peak Demand with every
 * system in range; its perfect runs are the two-thumb player's proofs on dealt seeds (scripts/reactor2-lib.ts).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import type { ArcadeInputEvent } from "../../src/lib/arcade/engine";
import {
  rcCheckpoint,
  rcWitnessRun,
  reactorGameFor,
  reactorStdParts,
  RC_CHECKPOINT_INTERVAL,
  RC_INPUT_HOLD,
  RC_LEVELS,
  RC_OUT_FULL,
  RC_REV_BET,
  RC_REV_PEAK,
  RC_STD_SPEC as spec,
  RC_STD_SPEC_V2,
  RC_STD_SPEC_V3,
  RC_TUNE_V2,
  RC_TUNE_V3,
  rcOutFull,
  type RcState,
} from "../../src/lib/arcade/reactor";
import { encodeReactorRun, replayReactorRun } from "../../src/lib/duel/reactor";
import PROOFS from "../fixtures/reactor2-proofs.json";
import PROOFS_V3 from "../fixtures/reactor3-proofs.json";
import type { Level } from "../../src/lib/levels/levels";
import { proofOf, reactorRaw2 } from "../reactor2-lib";
import type { StdEntry } from "./entry";

const LEVELS = Object.keys(RC_LEVELS) as Level[];
const FULL = process.env["CHECKS_FULL"] === "1";
const SEEDS = FULL ? Array.from({ length: 60 }, (_, i) => i * 7919 + 1) : [0, 1, 2, 3, 77, 10000, 123456789];
const rec = (s: RcState) => Object.fromEntries((reactorStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: RcState) => Object.fromEntries((reactorStdParts(s) ?? []).map((p) => [p.key, p.max]));

/** An input list played as the phone would (checkpoints included) and encoded for the server's replay. */
export function reactorRaw(seed: number, level: Level, events: readonly ArcadeInputEvent[]): string {
  const game = reactorGameFor(level);
  const at = new Map(events.map((e) => [e.t, e]));
  let s = game.init(seed);
  const cps = [];
  while (!game.isOver(s)) {
    s = game.step(s, at.get(s.tick + 1) ?? null);
    if (s.tick % RC_CHECKPOINT_INTERVAL === 0) cps.push(rcCheckpoint(s));
  }
  return encodeReactorRun({ seed, claimedScore: game.score(s), events: [...events], endTick: s.tick, checkpoints: cps });
}

/** reactorRev 1's entry: reactor2-check still runs it. */
export const entryV1: StdEntry = {
  type: "reactor",
  field: "reactorRev",
  rev: 1,
  parts: spec.parts,
  spec,
  perfect: () =>
    LEVELS.flatMap((level) =>
      SEEDS.map((seed) => {
        const { events } = rcWitnessRun(seed, level);
        const r = replayReactorRun(seed, reactorRaw(seed, level, events), 1, level);
        return { label: `${level} seed ${seed}'s reference run through the server replay${r.flagged ? " (FLAGGED)" : ""}`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [
    { label: "one key held for a tick, then a meltdown", score: replayReactorRun(4, reactorRaw(4, "normal", [{ t: 3, k: RC_INPUT_HOLD, a: 1, b: 0, c: 0, d: 0 }, { t: 4, k: RC_INPUT_HOLD, a: 0, b: 0, c: 0, d: 0 }]), 1, "normal").score },
    { label: "an acted init", score: reactorGameFor("normal").score({ ...reactorGameFor("normal").init(9), acted: 1 }), want: 1 },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: reactorGameFor("normal").score(reactorGameFor("normal").init(12)) },
    { label: "a whole run with no input", score: replayReactorRun(5, reactorRaw(5, "normal", []), 1, "normal").score },
  ],
  help: { terms: ["band", "twice", "gold stripe", "alarm", "meltdown"] },
  core: {
    fullAt: RC_OUT_FULL,
    at: (v: number) => ({ ...reactorGameFor("normal").init(3), acted: 1, out: v }),
    parts: (s: RcState) => reactorStdParts(s),
  },
  extra(ok) {
    // Systems: an equal share of 60 for each system at every level, and the four parts sum to 200.
    for (const level of LEVELS) {
      const n = RC_LEVELS[level].sys;
      ok(60 % n === 0, `reactor ${level}: 60 splits evenly over ${n} systems (${60 / n} each)`);
      const g = reactorGameFor(level);
      const s = { ...g.init(1), acted: 1, inBand: [2880, 2880, 2880, 2880, 2880, 2880], out: RC_OUT_FULL, outcome: Array(RC_LEVELS[level].alarms).fill(1), ended: 1 };
      const parts = reactorStdParts(s as RcState)!;
      ok(parts.reduce((a, p) => a + p.points, 0) === 200, `reactor ${level}: every part full sums to exactly 200`);
      const one = { ...s, inBand: s.inBand.map((v, i) => (i === 0 ? 0 : v)) } as RcState;
      ok(reactorStdParts(one)![1]!.points === 60 - 60 / n, `reactor ${level}: a system never in band costs exactly its ${60 / n}-point share`);
      const melt = { ...s, ended: 2 } as RcState;
      ok(reactorStdParts(melt)![3]!.points === 0, `reactor ${level}: a meltdown earns no No-meltdown points`);
    }
  },
};

const game2 = reactorGameFor("normal", RC_REV_PEAK);
const SAMPLE = FULL ? Array.from({ length: 30 }, (_, i) => i * 4) : [1, 40, 80];
export const entryV2: StdEntry = {
  type: "reactor",
  field: "reactorRev",
  rev: RC_REV_PEAK,
  parts: RC_STD_SPEC_V2.parts,
  spec: RC_STD_SPEC_V2,
  perfect: () =>
    LEVELS.flatMap((level) =>
      SAMPLE.map((i) => {
        const [seed, pc] = PROOFS[level][i] as [number, number[]];
        const r = proofOf(seed, level, pc).result;
        return { label: `${level} deal seed ${seed}, two thumbs, through the server replay${r.flagged ? " (FLAGGED)" : ""}`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [
    { label: "one key held for a tick, then left alone", score: replayReactorRun(4, reactorRaw2(4, "normal", [{ t: 3, k: RC_INPUT_HOLD, a: 1, b: 0, c: 0, d: 0 }, { t: 4, k: RC_INPUT_HOLD, a: 0, b: 0, c: 0, d: 0 }]), RC_REV_PEAK, "normal").score },
    { label: "an acted init", score: game2.score({ ...game2.init(9), acted: 1 }), want: 1 },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: game2.score(game2.init(12)) },
    { label: "a whole run with no input", score: replayReactorRun(5, reactorRaw2(5, "normal", []), RC_REV_PEAK, "normal").score },
  ],
  help: { terms: ["range", "Peak Demand", "gold stripe", "alarm", "meltdown"] },
  core: {
    fullAt: RC_TUNE_V2.outFull,
    at: (v: number) => ({ ...game2.init(3), acted: 1, out: v }),
    parts: (s: RcState) => reactorStdParts(s),
  },
  extra(ok) {
    for (const level of LEVELS) {
      const g = reactorGameFor(level, RC_REV_PEAK);
      const n = RC_LEVELS[level].sys;
      const s = { ...g.init(1), acted: 1, inBand: Array(6).fill(RC_TUNE_V2.sysFull), out: RC_TUNE_V2.outFull, outcome: Array(RC_LEVELS[level].alarms).fill(1), ended: 1 } as RcState;
      const pts = (x: RcState) => reactorStdParts(x)!.map((p) => p.points).join();
      ok(pts(s) === "100,60,25,15", `reactor rev 2 ${level}: every part full sums to exactly 200`);
      ok(pts({ ...s, inBand: s.inBand.map((v, i) => (i === 0 ? 0 : v)) }) === `100,${60 - 60 / n},25,15`, `reactor rev 2 ${level}: a system never in range costs exactly its ${60 / n}-point share`);
      ok(pts({ ...s, ended: 2 }) === "100,60,25,0", `reactor rev 2 ${level}: a meltdown loses the 15 and nothing else`);
    }
  },
};

/** reactorRev 3 (26 Dec 2026): the gold stripe pays all round and cuts out over the top; the same four maximums. */
const game3 = reactorGameFor("normal", RC_REV_BET);
export const entry: StdEntry = {
  type: "reactor",
  field: "reactorRev",
  rev: RC_REV_BET,
  parts: RC_STD_SPEC_V3.parts,
  spec: RC_STD_SPEC_V3,
  liveSpec: true,
  perfect: () =>
    LEVELS.flatMap((level) =>
      SAMPLE.map((i) => {
        const [seed, pc] = PROOFS_V3[level][i] as [number, number[]];
        const r = proofOf(seed, level, pc, RC_REV_BET).result;
        return { label: `${level} deal seed ${seed}, two thumbs, through the server replay${r.flagged ? " (FLAGGED)" : ""}`, score: r.flagged ? -1 : r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [
    { label: "one key held for a tick, then left alone", score: replayReactorRun(4, reactorRaw2(4, "normal", [{ t: 3, k: RC_INPUT_HOLD, a: 1, b: 0, c: 0, d: 0 }, { t: 4, k: RC_INPUT_HOLD, a: 0, b: 0, c: 0, d: 0 }], RC_REV_BET), RC_REV_BET, "normal").score },
    { label: "an acted init", score: game3.score({ ...game3.init(9), acted: 1 }), want: 1 },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: game3.score(game3.init(12)) },
    { label: "a whole run with no input", score: replayReactorRun(5, reactorRaw2(5, "normal", [], RC_REV_BET), RC_REV_BET, "normal").score },
  ],
  help: { terms: ["range", "Peak Demand", "gold stripe", "alarm", "meltdown"] },
  core: {
    fullAt: RC_TUNE_V3.outFull,
    at: (v: number) => ({ ...game3.init(3), acted: 1, out: v }),
    parts: (s: RcState) => reactorStdParts(s),
  },
  extra(ok) {
    for (const level of LEVELS) {
      const g = reactorGameFor(level, RC_REV_BET);
      const n = RC_LEVELS[level].sys;
      const s = { ...g.init(1), acted: 1, inBand: Array(6).fill(RC_TUNE_V3.sysFull), out: rcOutFull({ level, rev: RC_REV_BET }), outcome: Array(RC_LEVELS[level].alarms).fill(1), ended: 1 } as RcState;
      const pts = (x: RcState) => reactorStdParts(x)!.map((p) => p.points).join();
      ok(pts(s) === "100,60,25,15", `reactor rev 3 ${level}: every part full sums to exactly 200`);
      ok(pts({ ...s, inBand: s.inBand.map((v, i) => (i === 0 ? 0 : v)) }) === `100,${60 - 60 / n},25,15`, `reactor rev 3 ${level}: a system never in range costs exactly its ${60 / n}-point share`);
      ok(pts({ ...s, ended: 2 }) === "100,60,25,0", `reactor rev 3 ${level}: a meltdown loses the 15 and nothing else`);
    }
  },
};
