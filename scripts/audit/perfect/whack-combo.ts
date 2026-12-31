/**
 * Bonk's coin challenge. Walk every possible target count, then exercise
 * real Classic deals with encoded taps, checkpoints and the server grader.
 * bun scripts/audit/perfect/whack-combo.ts 300
 */
import assert from "node:assert/strict";
import type { ArcadeInputEvent } from "../../../src/lib/arcade/engine";
import {
  WHACK_AGREED,
  WHACK_BOMB,
  WHACK_CHECKPOINT_INTERVAL,
  WHACK_INPUT_TAP,
  WHACK_LIFE_END_TICKS,
  WHACK_MAX_UP,
  WHACK_NO_FLIP_TAIL_TICKS,
  WHACK_NO_TARGET_TAIL_TICKS,
  WHACK_REV_AGREED,
  WHACK_RUN_TICKS,
  whackCheckpoint,
  whackGameFor,
} from "../../../src/lib/arcade/whack";
import { generatePuzzle } from "../../../src/lib/duel/generate.server";
import {
  challengeById,
  challengeTarget,
  evaluateChallenge,
  withoutPhoneTime,
} from "../../../src/lib/duel/practiceChallenges";
import { withSeededRandom } from "../../../src/lib/duel/random";
import type { WhackPuzzleData } from "../../../src/lib/duel/types";
import { encodeWhackRun } from "../../../src/lib/duel/whack";
import { WHACK_PACE, WHACK_PROVED_SEED, whackRoute } from "../../../src/lib/duel/whackDeal.server";
import { replayAudit } from "./replay";

const combo = challengeById("whack.combo-king")!;
assert.equal(combo.type, "whack");
assert.equal(combo.level, "classic");
assert.equal(combo.coins, 100);
assert.equal(challengeTarget(combo.goal), 60);

// A course starts at most one pop per tick. Include even counts that
// a particular generator might never give out.
const clean = { wrong: 0, bombs: 0, empty: 0 };
const test = (extra: Record<string, unknown>) => evaluateChallenge(combo, { score: 0, extra });
for (const totalTargets of [undefined, 0, -1]) {
  assert(!test({ totalTargets, hits: 0, ...clean }).met);
  assert(!test({ totalTargets, hits: 60, ...clean }).met);
}
for (let totalTargets = 1; totalTargets <= WHACK_RUN_TICKS; totalTargets++) {
  const hits = Math.min(totalTargets, 60);
  const extra = { ...clean, totalTargets, hits };
  assert.deepEqual(test(extra), { met: true, value: 60 });
  assert(test({ ...extra, hits: totalTargets }).met);
  assert.deepEqual(test({ ...extra, hits: hits - 1 }), { met: false, value: hits - 1 });
  for (const fault of Object.keys(clean)) {
    assert(!test({ ...extra, [fault]: 1 }).met);
    assert(!test({ ...extra, [fault]: undefined }).met);
  }
  for (const level of ["hard", "expert"] as const) {
    assert(!evaluateChallenge(combo, { score: 200, extra, level }).met);
  }
}
console.log(WHACK_RUN_TICKS, "positive target counts and all three faults checked");

// In the Classic schedule at most three pops are up at once. Even at
// switches each eligible interval is open for at least 36 ticks. Thus
// start[i+3] >= start[i]+36. An 11-tick reaction plus two 12-tick
// intervals is at most 35 ticks, even if three become eligible together.
// This gives a legal tap for every target independently of the score cap.
const spacing = WHACK_PACE.moveTicks;
const minWindow = Math.min(
  WHACK_LIFE_END_TICKS,
  WHACK_AGREED.minWindowTicks,
  WHACK_NO_FLIP_TAIL_TICKS,
  WHACK_NO_TARGET_TAIL_TICKS,
);
assert.equal(minWindow, 36);
assert.equal(WHACK_MAX_UP, 3);
assert.equal(spacing, 12);
function cleanCourse(deal: WhackPuzzleData) {
  assert.equal(deal.whackRev, WHACK_REV_AGREED);
  assert(!deal.bonkLevel);
  const { from, to, hole, total } = whackGameFor(deal.whackRev, deal.bonkLevel).init(
    deal.seed,
  ).schedule;
  const starts = from!
    .flatMap((at, i) => (at ? [{ at, end: to![i]!, hole: hole[i]! }] : []))
    .sort((a, b) => a.at - b.at || a.end - b.end);
  assert(total > 0);
  assert.equal(starts.length, total);
  let last = -spacing;
  return starts.map(({ at, end, hole }, i): ArcadeInputEvent => {
    assert(end - at >= minWindow);
    if (i >= WHACK_MAX_UP) assert(at - starts[i - WHACK_MAX_UP]!.at >= minWindow);
    last = Math.max(at + 11, last + spacing);
    assert(last < end && last <= WHACK_RUN_TICKS);
    return { t: last, k: WHACK_INPUT_TAP, a: hole, b: 0, c: 0, d: 0 };
  });
}

const audit = replayAudit();
function replay(p: WhackPuzzleData, events: ArcadeInputEvent[], mistake?: keyof typeof clean) {
  const game = whackGameFor(p.whackRev, p.bonkLevel);
  let state = game.init(p.seed);
  const checkpoints = [];
  let i = 0;
  while (!game.isOver(state)) {
    state = game.step(state, events[i]?.t === state.tick + 1 ? events[i++]! : null);
    if (state.tick % WHACK_CHECKPOINT_INTERVAL === 0) checkpoints.push(whackCheckpoint(state));
  }
  assert.equal(i, events.length);
  const claimedScore = game.score(state);
  const raw = encodeWhackRun({
    seed: p.seed,
    claimedScore,
    events,
    endTick: state.tick,
    checkpoints,
  });
  const result = audit.grade(p, raw, 0, undefined, 0);
  assert.equal(result.score, claimedScore);
  const extra = result.extra!;
  assert.equal(extra.flagged, false);
  assert.equal(extra.hits, events.length - (mistake ? 1 : 0));
  assert.equal(extra.totalTargets, state.schedule.total);
  for (const k of Object.keys(clean)) assert.equal(extra[k], k === mistake ? 1 : 0);
  const run = { score: result.score, extra };
  const met = evaluateChallenge(combo, run);
  assert.deepEqual(evaluateChallenge(combo, withoutPhoneTime(run)), met);
  return { ...met, score: result.score };
}

const size = Number(process.argv[2] ?? 300);
assert(Number.isSafeInteger(size) && size > 0);
const totals: number[] = [];
const counts = new Map<number, number>();
const seen = new Set<number>();
let oldMisses = 0;
function check(p: WhackPuzzleData) {
  const taps = cleanCourse(p);
  const n = taps.length;
  seen.add(p.seed);
  totals.push(n);
  counts.set(n, (counts.get(n) ?? 0) + 1);
  const required = Math.min(n, 60);
  const got = replay(p, taps.slice(0, required));
  assert(got.met && got.value === 60);
  const short = replay(p, taps.slice(0, required - 1));
  assert(!short.met && short.value === required - 1);
  const perfect = whackRoute(p.seed, null);
  assert.equal(replay(p, perfect.taps).score, 200);
  if (n < 60) {
    oldMisses++;
    if (counts.get(n) === 1)
      console.log("Short course", p.seed, n, "earned", got.met, "one short", short.met);
  }
}
function deal(seed: number) {
  const p = withSeededRandom(seed, () => generatePuzzle("whack", { bankSeed: seed }));
  assert(p.type === "whack");
  return p;
}
const known = deal(444899);
assert.equal(known.seed, 1412332962);
assert.equal(cleanCourse(known).length, 58);
check(known);

// Insert a real disqualifying contact into the otherwise complete 58-hit
// run. Use an empty hole before the first pop, then a hat or hedgehog that
// never becomes a target. Leave the clean contacts at exactly the same times.
const allHits = cleanCourse(known);
const board = whackGameFor(known.whackRev, known.bonkLevel).init(known.seed).schedule;
for (const fault of ["empty", "wrong", "bombs"] as const) {
  const i = board.at.findIndex(
    (tick, j) =>
      !board.to![j] &&
      (board.kind[j] === WHACK_BOMB) === (fault === "bombs") &&
      allHits.every((tap) => Math.abs(tap.t - (tick + 11)) >= spacing),
  );
  if (fault !== "empty") assert(i >= 0);
  const miss = {
    ...allHits[0]!,
    t: fault === "empty" ? 15 : board.at[i]! + 11,
    a: fault === "empty" ? 0 : board.hole[i]!,
  };
  const attempts = [...allHits, miss].sort((a, b) => a.t - b.t);
  assert(!replay(known, attempts, fault).met);
}
check({ ...known, seed: WHACK_PROVED_SEED.normal });
for (let i = 0; i < size; i++) check(deal(71000 + i * 7919));
audit.close();
console.log({
  deals: totals.length,
  seeds: seen.size,
  min: Math.min(...totals),
  max: Math.max(...totals),
  oldMisses,
  fullScores: totals.length,
  grades: totals.length * 3 + 3,
});
