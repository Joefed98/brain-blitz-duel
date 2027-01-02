/**
 * Breaker under the arcade scoring standard (brkRev 11, 29 Oct 2026; docs/arcade-standard/breaker.md).
 * Parts: bricks (a straight line on the share of all 108 bricks, gold included) 140, clearing the wall 10, speed 20
 * (full with half the run left, evenly to 0 at the buzzer; only when cleared), gold bricks 30 (10 each). Total 200.
 *
 * perfect(): a flawless skill-band bot run on brkRev 11 (scripts/fixtures/breaker-standard-perfect.json: every brick,
 * all 3 gold, the wall cleared at 35 s), replayed by the server (replayBreakerRun) and split into parts with the sim's
 * own breakerStdParts.
 * Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Retro overhaul): the entry moved to the dealt
 * stamp, brkRev 12 (the 9-row wall, 81 bricks), its perfect run scripts/fixtures/breaker-clear-perfect.json (a flawless
 * bot run at 200, recorded by scripts/breaker-clear-perfect-record.ts).
 * Changed with Joe's approval, 27 Nov 2026 (routine consequence of D5's brkRev 13, the ladder): the entry moved to the
 * dealt stamp, brkRev 13 (brkRev 12's wall, the bricks full at 79 of 81, the gold bricks 15 each), its perfect run
 * scripts/fixtures/breaker-ladder-perfect.json.
 * Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14): the entry moved to the dealt
 * stamp, brkRev 14 (brkRev 13's play with one seeded 8 s window where bricks count twice), its perfect run
 * scripts/fixtures/breaker-overcharge-perfect.json (breaker-ladder-perfect.json's run with brkRev 14's checkpoints,
 * scripts/breaker-overcharge-perfect-record.ts).
 * brkRev 16 (22 Dec 2026, the gameplay record) is `earlier` below: bricks 180 on the wall's hits, the clear 10, speed 10;
 * brkRev 14's entry moved to archive/breaker.ts (release-standard.ts).
 * brkRev 17 (26 Dec 2026, the last launch) is `entry`: bricks 100 on the wall's hits, those made by a charged ball 60, the
 * clear 20, speed 20; `earlierToo` since brkRev 18 (2 Jan 2027, the difficulty pass), which is `entry`: 90, 60, 25 and 25.
 */
import { BRK16_DOUBLE, BRK16_SPEC, BRK17_SPEC, BRK18_SPEC, BRK_REV_CHARGE, BRK_REV_DRILL, BRK_REV_LAUNCH, BRK_RUN_TICKS, brk16Parts, brk17Parts, brk17RodeFull, brk18Parts, breakerGameFor, type BrkState } from "../../src/lib/arcade/breaker";
import { BREAKER16_DEAL_NORMAL } from "../../src/lib/duel/breakerDealV16.server";
import { BREAKER17_DEAL_NORMAL } from "../../src/lib/duel/breakerDealV17.server";
import { BREAKER18_DEAL_NORMAL } from "../../src/lib/duel/breakerDealV18.server";
import { breaker16Oracle } from "../breaker16-oracle";
import { breaker17Oracle } from "../breaker17-oracle";
import { breaker18Oracle } from "../breaker18-oracle";
import type { StdEntry } from "./entry";

const live = breakerGameFor(BRK_REV_CHARGE);
const rec = (s: BrkState) => Object.fromEntries(brk16Parts(s).map((p) => [p.key, p.points]));
const maxes = (s: BrkState) => Object.fromEntries(brk16Parts(s).map((p) => [p.key, p.max]));
/** A wall of 180 one-hit bricks with `n` of them gone: the core's line, a point a brick. */
const broken = (n: number): BrkState => ({ ...live.init(1), acted: 1, gild: new Array(180).fill(0), maxHp: new Array(180).fill(1), bricks: Array.from({ length: 180 }, (_, i) => (i < n ? 0 : 1)) });

/** brkRev 16's entry: its proofs still run as an archived one. */
export const earlier: StdEntry = {
  type: "breaker",
  field: "brkRev",
  rev: BRK_REV_CHARGE,
  before: 15,
  parts: BRK16_SPEC.parts,
  spec: BRK16_SPEC,
  liveSpec: true,
  perfect: () =>
    [0, 1, 77, 119].map((i) => {
      const seed = BREAKER16_DEAL_NORMAL[i]!;
      const r = breaker16Oracle(seed, "normal").result;
      return { label: `deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
    }),
  played: () => [{ label: "a launch and nothing hit", score: live.score({ ...live.init(4), acted: 1 }), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: live.score(live.init(12)) }],
  core: { fullAt: 180, at: broken, parts: brk16Parts },
  extra(ok) {
    const speed = (t: number) => rec({ ...broken(180), cleared: true, endedTick: t })["speed"];
    ok(speed(75 * 60) === 10 && speed(BRK_RUN_TICKS) === 0 && speed(75 * 60 + 1) === 9 && speed(0) === 10, "breaker: speed 10 by 75 s, 0 at the buzzer");
    ok(rec({ ...broken(180), endedTick: 10 })["speed"] === 0 && rec({ ...broken(180), endedTick: 10 })["clear"] === 0, "breaker: no clear or speed points without the clear");
    ok(live.score({ ...broken(60), charged: 40, powerUps: 4, queue: [BRK16_DOUBLE], goldBroken: 3, bestChain: 30 }) === 60, "breaker: charges, powers, gold and chains pay nothing of their own");
  },
};

const next = breakerGameFor(BRK_REV_LAUNCH);
const rec17 = (s: BrkState) => Object.fromEntries(brk17Parts(s).map((p) => [p.key, p.points]));
/** A wall of 100 one-hit bricks with `n` of them gone and `rode` of the hits made by a charged ball. */
const broken17 = (n: number, rode = 0): BrkState => ({ ...next.init(1), acted: 1, gild: new Array(100).fill(0), maxHp: new Array(100).fill(1), bricks: Array.from({ length: 100 }, (_, i) => (i < n ? 0 : 1)), rode });

/** brkRev 17's entry: its proofs still run as an archived one. */
export const earlierToo: StdEntry = {
  type: "breaker",
  field: "brkRev",
  rev: BRK_REV_LAUNCH,
  before: BRK_REV_CHARGE,
  parts: BRK17_SPEC.parts,
  spec: BRK17_SPEC,
  liveSpec: true,
  perfect: () =>
    [0, 1, 77, 119].map((i) => {
      const seed = BREAKER17_DEAL_NORMAL[i]!;
      const r = breaker17Oracle(seed, "normal").result;
      return { label: `deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec17(r.state), partMaxes: Object.fromEntries(brk17Parts(r.state).map((p) => [p.key, p.max])) };
    }),
  played: () => [{ label: "a launch and nothing hit", score: next.score({ ...next.init(4), acted: 1 }), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: next.score(next.init(12)) }],
  core: { fullAt: 100, at: (v: number) => broken17(v), parts: brk17Parts },
  extra(ok) {
    const full = brk17RodeFull(broken17(0));
    const charge = (n: number) => rec17(broken17(80, n))["charge"]!;
    ok(charge(0) === 0 && charge(full) === 60 && charge(full + 9) === 60 && charge(full - 1) < 60, `breaker: the charged hits fill at ${full} of a wall of 100`);
    ok(Array.from({ length: full }, (_, n) => charge(n)).every((v, n) => v === Math.trunc((60 * n) / full)), "breaker: the charged hits pay on a straight line");
    const speed = (t: number) => rec17({ ...broken17(100), cleared: true, endedTick: t })["speed"];
    ok(speed(75 * 60) === 20 && speed(BRK_RUN_TICKS) === 0 && speed(75 * 60 + 1) === 19 && speed(0) === 20, "breaker: speed 20 by 75 s, 0 at the buzzer");
    ok(rec17({ ...broken17(100), endedTick: 10 })["speed"] === 0 && rec17({ ...broken17(100), endedTick: 10 })["clear"] === 0, "breaker: no clear or speed points without the clear");
    ok(next.score({ ...broken17(100), cleared: true, endedTick: 60 * 60 }) === 140, "breaker: the whole wall by plain returns is 140 at most");
    ok(next.score({ ...broken17(60), charged: 40, shots: 6, powerUps: 4, queue: [BRK16_DOUBLE], goldBroken: 3, bestChain: 30 }) === 60, "breaker: charged returns, launches, powers, gold and chains pay nothing of their own");
  },
};

const drill = breakerGameFor(BRK_REV_DRILL);
const rec18 = (s: BrkState) => Object.fromEntries(brk18Parts(s).map((p) => [p.key, p.points]));
/** A wall of 100 one-hit bricks with `n` of them gone and `rode` of the hits made by a charged ball. */
const broken18 = (n: number, rode = 0): BrkState => ({ ...drill.init(1), acted: 1, gild: new Array(100).fill(0), maxHp: new Array(100).fill(1), bricks: Array.from({ length: 100 }, (_, i) => (i < n ? 0 : 1)), rode });

export const entry: StdEntry = {
  type: "breaker",
  field: "brkRev",
  rev: BRK_REV_DRILL,
  before: BRK_REV_LAUNCH,
  parts: BRK18_SPEC.parts,
  spec: BRK18_SPEC,
  liveSpec: true,
  perfect: () =>
    [0, 1, 37, 59].map((i) => {
      const seed = BREAKER18_DEAL_NORMAL[i]!;
      const r = breaker18Oracle(seed, "normal").result;
      return { label: `deal seed ${seed}'s oracle run through the server replay`, score: r.score, parts: rec18(r.state), partMaxes: Object.fromEntries(brk18Parts(r.state).map((p) => [p.key, p.max])) };
    }),
  played: () => [{ label: "a launch and nothing hit", score: drill.score({ ...drill.init(4), acted: 1 }), want: 1 }],
  idle: () => [{ label: "an untouched init(12)", score: drill.score(drill.init(12)) }],
  help: { terms: ["the wall’s hits", "charged ball", "every brick gone", "75 s"] },
  core: { fullAt: 100, at: (v: number) => broken18(v), parts: brk18Parts },
  extra(ok) {
    const full = brk17RodeFull(broken18(0));
    const charge = (n: number) => rec18(broken18(80, n))["charge"]!;
    ok(charge(0) === 0 && charge(full) === 60 && charge(full + 9) === 60 && charge(full - 1) < 60, `breaker: the charged hits fill at ${full} of a wall of 100`);
    ok(Array.from({ length: full }, (_, n) => charge(n)).every((v, n) => v === Math.trunc((60 * n) / full)), "breaker: the charged hits pay on a straight line");
    const speed = (t: number) => rec18({ ...broken18(100), cleared: true, endedTick: t })["speed"];
    ok(speed(75 * 60) === 25 && speed(BRK_RUN_TICKS) === 0 && speed(75 * 60 + 1) === 24 && speed(0) === 25, "breaker: speed 25 by 75 s, 0 at the buzzer");
    ok(rec18({ ...broken18(100), endedTick: 10 })["speed"] === 0 && rec18({ ...broken18(100), endedTick: 10 })["clear"] === 0, "breaker: no clear or speed points without the clear");
    ok(drill.score({ ...broken18(100), cleared: true, endedTick: 60 * 60 }) === 140, "breaker: the whole wall by plain returns is 140 at most");
    ok(drill.score({ ...broken18(60), charged: 40, shots: 6, powerUps: 4, queue: [BRK16_DOUBLE], goldBroken: 3, bestChain: 30 }) === 54, "breaker: charged returns, launches, powers, gold and chains pay nothing of their own");
  },
};
