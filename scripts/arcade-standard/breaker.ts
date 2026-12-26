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
 * brkRev 16 (22 Dec 2026, the gameplay record) is `entry` below: bricks 180 on the wall's hits, the clear 10, speed 10.
 */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { BRK16_DOUBLE, BRK16_SPEC, BRK_REV_CHARGE, BRK_REV_OVERCHARGE, BRK_RUN_TICKS, brk16Parts, breakerGameFor, type BrkState, BRK_V11_CLEAR_POINTS, BRK_V11_CORE_MAX, BRK_V11_GOLD_MAX, BRK_V11_SPEED_MAX, breakerStdParts } from "../../src/lib/arcade/breaker";
import { replayBreakerRun } from "../../src/lib/duel/breaker";
import { BREAKER16_DEAL_NORMAL } from "../../src/lib/duel/breakerDealV16.server";
import { breaker16Oracle } from "../breaker16-oracle";
import type { StdEntry, StdRun } from "./entry";

const FIXTURE = new URL("../fixtures/breaker-overcharge-perfect.json", import.meta.url); // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)

/** The entry as it stood on brkRev 14 (brkRev 15 its rules and score exactly); kept for the rounds stored on it. */
export const earlier: StdEntry = {
  type: "breaker",
  field: "brkRev",
  rev: BRK_REV_OVERCHARGE, // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13); Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14)
  parts: [
    // Changed with Joe's approval, 27 Nov 2026 (D5's brkRev 13): the three labels below state its lines.
    // Changed with Joe's approval, 1 Dec 2026 (routine consequence of Overcharge's brkRev 14): the core's label names Overcharge.
    { key: "core", label: "Bricks destroyed (full at 79 of 81, gold included, twice in Overcharge)", max: BRK_V11_CORE_MAX },
    { key: "clear", label: "Wall cleared", max: BRK_V11_CLEAR_POINTS },
    { key: "speed", label: "Speed (cleared by 80 s: full)", max: BRK_V11_SPEED_MAX },
    { key: "gold", label: "Gold bricks (15 each, 2 of 3 fill it)", max: BRK_V11_GOLD_MAX },
  ],
  /** A perfect run through the real scoring path: the stored flawless run replayed by the server. */
  perfect(): StdRun[] {
    const fixture = JSON.parse(readFileSync(FIXTURE, "utf8")) as { rev: number; seed: number; raw: string };
    const raw = gunzipSync(Buffer.from(fixture.raw, "base64")).toString("utf8");
    const run = replayBreakerRun(fixture.seed, raw, fixture.rev);
    if (run.flagged) throw new Error(`breaker perfect run flagged: ${run.reason ?? ""}`);
    const p = breakerStdParts(run.state);
    return [{ label: "the stored flawless bot run, server replay", score: run.score, parts: { core: p.core, clear: p.clear, speed: p.speed, gold: p.gold } }];
  },
};

const live = breakerGameFor(BRK_REV_CHARGE);
const rec = (s: BrkState) => Object.fromEntries(brk16Parts(s).map((p) => [p.key, p.points]));
const maxes = (s: BrkState) => Object.fromEntries(brk16Parts(s).map((p) => [p.key, p.max]));
/** A wall of 180 one-hit bricks with `n` of them gone: the core's line, a point a brick. */
const broken = (n: number): BrkState => ({ ...live.init(1), acted: 1, gild: new Array(180).fill(0), maxHp: new Array(180).fill(1), bricks: Array.from({ length: 180 }, (_, i) => (i < n ? 0 : 1)) });

export const entry: StdEntry = {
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
  help: { terms: ["the wall’s hits", "every brick gone", "75 s"] },
  core: { fullAt: 180, at: broken, parts: brk16Parts },
  extra(ok) {
    const speed = (t: number) => rec({ ...broken(180), cleared: true, endedTick: t })["speed"];
    ok(speed(75 * 60) === 10 && speed(BRK_RUN_TICKS) === 0 && speed(75 * 60 + 1) === 9 && speed(0) === 10, "breaker: speed 10 by 75 s, 0 at the buzzer");
    ok(rec({ ...broken(180), endedTick: 10 })["speed"] === 0 && rec({ ...broken(180), endedTick: 10 })["clear"] === 0, "breaker: no clear or speed points without the clear");
    ok(live.score({ ...broken(60), charged: 40, powerUps: 4, queue: [BRK16_DOUBLE], goldBroken: 3, bestChain: 30 }) === 60, "breaker: charges, powers, gold and chains pay nothing of their own");
  },
};
