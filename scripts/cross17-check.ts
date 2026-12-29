import { crossingBank } from "./retro-b-cross";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import {
  crossFastAward,
  crossGameFor,
  crossCheckpoint,
  CROSS_CHECKPOINT_INTERVAL,
  crossFlowScore,
  crossTotalLanes,
} from "../src/lib/arcade/cross";
import type { CrossPuzzleData } from "../src/lib/duel/types";
import { crossFastPar } from "../src/lib/arcade/crossFast";
import { decodeCrossRun, encodeCrossRun, replayCrossRun } from "../src/lib/duel/cross";
import { retroSeeds } from "../src/lib/duel/retroDeals.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { HUMAN_LIMITS } from "./arcade-skill-bands/human";
import { ALL_LEVELS, playDealt } from "./d5-ladder-lib";
import { dealAt } from "./level-tune";

const bank = JSON.parse(
  gunzipSync(readFileSync("scripts/fixtures/retro-b-wins.json.gz")).toString(),
).cross;
for (const level of ALL_LEVELS) {
  const puzzle = withDealOptions({ pins: ["crossPreCargo"] }, () => dealAt("cross", level, 0));
  const game = crossGameFor(17, level);
  const list = retroSeeds.cross[level];
  assert.deepEqual(
    bank[level].map((w: { seed: number }) => w.seed),
    list,
  );
  assert(puzzle.type === "cross" && puzzle.crossRev === 17);
  assert.deepEqual(
    withDealOptions({ pins: ["crossPreFast"] }, () => dealAt("cross", level, 0)),
    { ...puzzle, crossRev: 16 },
  );
  let wins = 0,
    floorCount = 0,
    active = 0,
    tied = 0,
    minGap = Infinity;
  let planned: ReturnType<typeof crossingBank> | undefined;
  for (const { seed, raw } of bank[level]) {
    const par = crossFastPar(seed, level);
    const floor = { easy: 17, normal: 18, hard: 20, expert: 20 }[level] * 60;
    if (par === floor) floorCount++;
    const current: CrossPuzzleData = { ...puzzle, seed };
    // Prefer the human-limited general bot. If it misses, independently regenerate
    // the planner's route with a 15-tick look and 12-tick swipe spacing.
    let proved = false;
    for (const skill of ["perfect", "near", "great", "good", "average", "weak"] as const) {
      const run = await playDealt("cross", current, skill, HUMAN_LIMITS);
      const r = replayCrossRun(seed, run.raw, 17, level);
      assert(!r.flagged && r.score === run.score);
      if (r.score !== 200) continue;
      assert(r.state.crossings === 5 && r.state.fast === 20 && r.state.tick <= par && !r.livesLost);
      const g = gradeAnswer(current, run.raw, 0);
      assert(g.score === 200 && g.extra?.["flagged"] === false && g.extra["fast"] === 20);
      const events = decodeCrossRun(run.raw).events;
      for (let i = 1; i < events.length; i++)
        minGap = Math.min(minGap, events[i]!.t - events[i - 1]!.t);
      assert(minGap >= 9);
      assert.equal(par, Math.max(floor, r.state.tick));
      proved = true;
      wins++;
      console.log(["proof", level, seed, skill, par, r.state.tick, r.score].join(","));
      break;
    }
    if (!proved) {
      planned ??= crossingBank(level);
      const solution = planned.find((x) => x.seed === seed);
      assert(solution, level + " missing route " + seed);
      const inputs = decodeCrossRun(solution.raw).events;
      assert(inputs[0]!.t >= 16 && inputs.every((e, i) => !i || e.t - inputs[i - 1]!.t >= 12));
      assert.deepEqual(inputs, decodeCrossRun(raw).events);
      // branch(5) below applies these inputs to revision 17 and generates
      // its own checkpoints and claim for both server entry points.
    }
    // Branch on the upper safe deck of every crossing. The stopped player gets no further inputs through timeout.
    const old = replayCrossRun(seed, raw, 16, level);
    assert(!old.flagged && old.score === 200);
    assert.equal(gradeAnswer({ ...current, crossRev: 16 }, raw, 0).score, 200);
    const ev = new Map(decodeCrossRun(raw).events.map((e) => [e.t, e]));
    function branch(docks: number) {
      const stop = docks < 5;
      let s = game.init(seed),
        waiting = false,
        units = 0,
        extra = 0,
        last = 0;
      const events = [],
        checkpoints = [];
      while (!game.isOver(s) && s.tick < game.runTicks) {
        const e = waiting ? null : (ev.get(s.tick + 1) ?? null);
        if (e) events.push(e);
        s = game.step(s, e);
        const n = crossTotalLanes(s) + 2 * s.crossings;
        if (s.tick > s.oc!.from && s.tick <= s.oc!.to) extra += n - units;
        units = n;
        assert.equal(s.ocExtra, extra);
        if (s.crossings < 5) assert.equal(s.fast, 0);
        if (s.tick % CROSS_CHECKPOINT_INTERVAL === 0) checkpoints.push(crossCheckpoint(s));
        const score = game.score(s);
        assert(score >= last, "lost points on a clean route");
        last = score;
        if (stop && s.crossings === docks && s.lane === 9 && !s.hop) waiting = true;
      }
      assert.equal(s.crossings, docks);
      if (stop) assert(s.tick === 3600 && waiting && !s.dead);
      const log = encodeCrossRun({
        seed,
        claimedScore: last,
        events,
        endTick: s.tick,
        checkpoints,
      });
      const r = replayCrossRun(seed, log, 17, level),
        g = gradeAnswer(current, log, 0);
      assert(!r.flagged && r.score === last && g.score === last && g.extra?.["fast"] === s.fast);
      const parts = crossFlowScore(s);
      const streak = Math.min(30, Math.max(0, docks - 1) * 10);
      assert.equal(parts.features["streak"], streak);
      if (docks >= 4) assert.equal(parts.features["streak"], 30);
      assert.equal(s.fast, stop ? 0 : Math.max(0, 20 - Math.ceil(Math.max(0, s.tick - par) / 60)));
      assert.equal(last, parts.core + streak + s.fast!);
      return s;
    }
    const finish = branch(5),
      stop = branch(4);
    if (!proved) {
      assert.equal(game.score(finish), 200, level + " unproved " + seed);
      assert.equal(finish.tick, par);
      assert.equal(finish.fast, 20);
      wins++;
      console.log(["proof", level, seed, "planner", par, finish.tick, 200].join(","));
    }
    let previous = 0;
    for (const docks of [0, 1, 2, 3]) {
      const held = branch(docks);
      assert(game.score(held) >= previous);
      previous = game.score(held);
    }
    assert(game.score(stop) >= previous);
    if (stop.ocExtra) active++;
    assert(game.score(finish) >= game.score(stop));
    if (game.score(finish) === game.score(stop)) tied++;
    console.log(
      ["pair", level, seed, game.score(stop), game.score(finish), stop.ocExtra].join(","),
    );
  }
  assert.equal(wins, list.length);
  console.log("PASS", level, { wins, floorCount, active, tied, minGap });
}
for (let pool = 0; pool <= 20; pool++)
  for (let tick = 0; tick <= 3600; tick++) {
    const expected = Math.max(0, pool - Math.max(0, Math.ceil((tick - 1020) / 60)));
    assert.equal(crossFastAward(pool, tick, 1020), expected);
    assert(crossFastAward(pool, tick + 1, 1020) <= expected);
  }
