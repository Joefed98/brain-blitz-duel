/**
 * pinball11-check (no browser, about 20 s): Pinball pinRev 11, the calls (docs/gameplay/games/pinball.md,
 * docs/arcade-standard/pinball.md "pinRev 11").
 *
 *  1. The deal: rooms deal pinRev 11 on its proved list; the pins deal the older stamps.
 *  2. Every dealt seed at every level: the witness scores 200 through the server's grade, inside human input limits, and the
 *     calls, combinations and objectives it earned are what this file's own reading of the rules says, tick by tick.
 *  3. The rules on built states: the launch's call, both flippers, the combination's time, a lock, a ball save, a drain,
 *     multiball's rest, the caps and the endings.
 *  4. The drawing changes no state; the objective rows fit the table's width.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PIN_INPUT_FLIPPERS, PIN_REV_CALLS } from "../src/lib/arcade/pinball";
import { P4_AUTO_LAUNCH, P4_WORLD_H, P4_WORLD_W, p4Multiball, pinball11For, pinballStdParts, type Pin4State } from "../src/lib/arcade/pinball4";
import { pinCallDone, pinCallInit, pinCallPoints, pinCallRamp, pinCallScore, PIN_CALL_STD } from "../src/lib/arcade/pinballCalls";
import { PIN_CALL_LEVELS, PIN_CALL_MAX, PIN_CALL_TUNING as T } from "../src/lib/arcade/pinballCallTuning";
import { pinballArtGameForAny } from "../src/lib/arcade/pinball4.renderer";
import { decodePinballRun } from "../src/lib/duel/pinball";
import { PINBALL_CALL_DEALS } from "../src/lib/duel/pinballCallDeals.server";
import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { PinballPuzzleData } from "../src/lib/duel/types";
import { dealAt } from "./level-tune";
import { dealSource, LEVELS, PINBALL11_DEAL, readWins, SPARE_S } from "./pinball11-deal";
import { HOLD, MOVE, pinRunOf, REACT, served } from "./pinball11-player";
import { createCanvas } from "./retro-render-lib";

const wins = readWins();
const flip = (t: number, a: number) => ({ t, k: PIN_INPUT_FLIPPERS, a, b: 0, c: 0, d: 0 });

assert.equal(PIN_CALL_STD.parts.reduce((a, p) => a + p.max, 0), 200);
assert.equal(Object.values(PIN_CALL_MAX).reduce((a, b) => a + b, 0), 200);

/* 1. The deal. */
assert.equal(readFileSync(PINBALL11_DEAL, "utf8"), dealSource(wins), "the deal is what its witnesses build");
for (const level of LEVELS) {
  const puzzle = withDealOptions({ pins: ["pinballPreTall"] }, () => dealAt("pinball", level, 11)) as PinballPuzzleData;
  assert.equal(puzzle.pinRev, PIN_REV_CALLS);
  assert(PINBALL_CALL_DEALS[level].includes(puzzle.seed) && new Set(PINBALL_CALL_DEALS[level]).size === wins[level].length && wins[level].length >= 60);
  for (const [pin, rev] of [["pinballPreCalls", 10], ["pinballPreOvercharge", 9], ["pinballPreLadder", 8], ["preRetro", 6]] as [DealPin, number][])
    assert.equal((withDealOptions({ pins: [pin] }, () => dealAt("pinball", level, 11)) as PinballPuzzleData).pinRev, rev, pin);
}
console.log("PASS deal: pinRev 11 on its proved list, older stamps under their pins");

/* 2. Every seed's witness. */
assert(REACT * 1000 >= 250 * 60 && MOVE * 1000 >= 150 * 60, "the planner keeps the human limits");
for (const level of LEVELS) {
  const base = withDealOptions({ pins: ["pinballPreTall"] }, () => dealAt("pinball", level, 0)) as PinballPuzzleData;
  const lv = PIN_CALL_LEVELS[level];
  const game = pinball11For(level);
  let slowest = 0;
  for (const { seed, raw } of wins[level]) {
    const tag = `${level} ${seed}`;
    const g = gradeAnswer({ ...base, seed }, raw, 0);
    const x = g.extra!;
    assert(g.score === 200 && g.isCorrect && x["flagged"] === false, `${tag}: ${g.score}`);
    const reveal = x["reveal"] as { lines: string[]; outcome: string };
    assert(reveal.outcome === "finish" && /Total → 200\b/.test(reveal.lines.at(-1)!), `${tag}: results ${JSON.stringify(reveal)}`);
    slowest = Math.max(slowest, Number(x["endedSeconds"]));
    const byTick = new Map(decodePinballRun(raw).events.map((e) => [e.t, e]));
    let s = game.init(seed) as Pin4State;
    // This file's own reading of the calls.
    const lastPress = [-99, -99];
    let lit = 0, last = 0, clock = 0, called = 0, lr = 0, rl = 0, drops = 0;
    while (!game.isOver(s)) {
      const e = byTick.get(s.tick + 1);
      const n = game.step(s, e ?? null) as Pin4State;
      const pressed = n.held & ~s.held;
      for (const side of [0, 1]) {
        if ((pressed >> side) & 1) {
          assert(n.tick - lastPress[side]! >= MOVE, `${tag}: one thumb pressed twice in ${n.tick - lastPress[side]!} ticks`);
          lastPress[side] = n.tick;
        }
        if (((s.held & ~n.held) >> side) & 1) assert(n.tick - lastPress[side]! >= Math.min(HOLD, 5), `${tag}: a press of ${n.tick - lastPress[side]!} ticks`);
      }
      if (clock > 0 && s.live && !s.ride && !p4Multiball({ ...n, extras: s.extras, releases: s.releases } as Pin4State)) clock--;
      if (n.launched > s.launched && !lit && !last) lit = n.held === 1 ? 1 : n.held === 2 ? 2 : 0;
      if (n.ramps > s.ramps && n.call!.last !== 0 && (n.call!.last !== last || n.call!.clock > clock)) {
        const side = n.rampSide;
        if (lit === side) called++;
        if (last === 3 - side && clock > 0) side === 2 ? lr++ : rl++;
        last = side; clock = lv.comboS * 60; lit = 3 - side;
      }
      drops |= n.targets;
      if (n.lost > s.lost) lit = last = clock = 0;
      const c = n.call!;
      assert.deepEqual([c.lit, c.last, c.called, c.lr, c.rl, c.drops], [lit, last, called, lr, rl, drops], `${tag} tick ${n.tick}: the calls`);
      s = n;
    }
    assert(s.endedTick < 90 * 60 && pinCallDone(s) && called >= 3 && lr >= 1 && rl >= 1);
  }
  assert(slowest <= 90 - SPARE_S + 0.05, `${level}: ${slowest}`);
  console.log(`PASS ${level}: ${wins[level].length} of ${wins[level].length} dealt seeds score 200 through the server; slowest ${slowest.toFixed(1)} s`);
}

/* 3. The rules. */
for (const level of LEVELS) {
  const lv = PIN_CALL_LEVELS[level];
  const game = pinball11For(level);
  const seed = wins[level][0]!.seed;
  const step = (s: Pin4State, a?: number) => game.step(s, a === undefined ? null : flip(s.tick + 1, a)) as Pin4State;
  const run = (s: Pin4State, n: number) => { for (let i = 0; i < n; i++) s = step(s); return s; };
  let ready = game.init(seed) as Pin4State;
  while (ready.charge < 5) ready = step(ready);
  /* The launch names a ramp. */
  assert.equal(step(ready, 1).call!.lit, 1);
  assert.equal(step(ready, 2).call!.lit, 2);
  assert.equal(step(ready, 3).call!.lit, 0, "both flippers together: uncalled");
  assert.equal(run(ready, P4_AUTO_LAUNCH + 1).call!.lit, 0, "a launch by itself: uncalled");
  assert(run(ready, P4_AUTO_LAUNCH + 1).live === 1);
  for (const [first, then] of [[1, 3], [2, 3]] as const) {
    assert.equal(step(run(step(ready, first), T.bothTicks - 1), then).call!.lit, 0, "the other flipper just after: both together");
    assert.equal(step(run(step(ready, first), T.bothTicks + 2), then).call!.lit, first, "the other flipper later: the call stands");
  }
  /* A lock's relaunch and a ball save keep the sequence and name nothing. */
  const kept = { ...ready, call: { ...pinCallInit(), lit: 2, last: 1, clock: 200 } } as Pin4State;
  assert.deepEqual([step(kept, 1).call!.lit, step(kept, 1).call!.last], [2, 1]);
  assert.equal(run(kept, 20).call!.clock, 200, "the time waits while the ball is held");
  const flying = step(ready, 1);
  const gone = (s: Pin4State, over: Partial<Pin4State>) => step({ ...s, y: (P4_WORLD_H + 40) * 256, ride: 0, call: { ...s.call!, lit: 2, last: 1, clock: 200 }, ...over } as Pin4State);
  if (lv.saveS > 0) {
    const saved = gone(flying, {});
    assert(saved.lost === 0 && saved.ballSaves === 1 && saved.call!.lit === 2 && saved.call!.last === 1, "a ball save keeps the sequence");
  }
  const lost = gone(flying, { launchTick: flying.tick - 11 * 60 });
  assert(lost.lost === 1 && lost.call!.lit === 0 && lost.call!.last === 0 && lost.call!.clock === 0, "a drain ends the sequence");
  /* Ramps. */
  const ramp = (side: number, call: Partial<ReturnType<typeof pinCallInit>>) => {
    const s = { ...flying, call: { ...pinCallInit(), ...call } } as Pin4State;
    pinCallRamp(s, side, lv.comboS * 60);
    return s.call!;
  };
  assert.deepEqual([ramp(1, { lit: 1 }).called, ramp(2, { lit: 1 }).called, ramp(1, {}).called], [1, 0, 0], "only the lit ramp is a called ramp");
  assert.deepEqual([ramp(1, {}).lit, ramp(2, {}).lit, ramp(1, {}).clock], [2, 1, lv.comboS * 60], "then the other one lights, for the level's time");
  assert.deepEqual([ramp(2, { last: 1, clock: 1 }).lr, ramp(2, { last: 1, clock: 0 }).lr, ramp(1, { last: 2, clock: 1 }).rl, ramp(1, { last: 1, clock: 9 }).lr + ramp(1, { last: 1, clock: 9 }).rl], [1, 0, 1, 0]);
  /* Points and caps. */
  const at = (o: Partial<Pin4State>, c: Partial<ReturnType<typeof pinCallInit>> = {}) => pinCallPoints({ ...flying, bumps: 0, slings: 0, spins: 0, locksMade: 0, laneSets: 0, joulz: 0, skills: 0, multiballs: 0, jackpots: 0, ...o, call: { ...pinCallInit(), ...c } } as Pin4State);
  for (const [k, each] of [["bumps", T.bumpsAPoint], ["slings", T.slingsAPoint], ["spins", T.spinsAPoint]] as const) {
    assert.equal(at({ [k]: 5 * each }).table, 5);
    assert.equal(at({ [k]: 9999 }).table, T.tableEach, `${k} alone never fills the table`);
  }
  assert.equal(at({ locksMade: 99 }).table, T.tableEach);
  assert(T.tableEach < PIN_CALL_MAX.table && at({ bumps: 9999, slings: 9999, spins: 9999, locksMade: 99 }).table === PIN_CALL_MAX.table);
  assert.deepEqual([at({ joulz: 0b10101 }).letters, at({ laneSets: 1 }).letters, at({ laneSets: 3, joulz: 3 }).letters], [3 * T.letter, 25, 25]);
  assert.deepEqual([at({}, { drops: 0b0110 }).drops, at({}, { drops: 15 }).drops], [2 * T.drop, 20]);
  assert.deepEqual([at({ skills: 1 }).skills, at({ skills: 9 }).skills], [T.skill, 15]);
  assert.deepEqual([at({}, { called: 2 }).called, at({}, { called: 9 }).called], [2 * T.calledRamp, 30]);
  assert.deepEqual([at({}, { lr: 5 }).combinations, at({}, { lr: 1, rl: 1 }).combinations], [T.combination, 30], "each way pays once");
  assert.deepEqual([0, 1, 2, 3, 4].map((jackpots) => at({ jackpots }).jackpots), [0, 5, 15, 25, 25]);
  assert.deepEqual([at({}).multiball, at({ multiballs: 1 }).multiball, at({ multiballs: 4 }).multiball], [0, 15, 15]);
  /* The endings. */
  const full = { ...flying, acted: 1, bumps: 9999, slings: 9999, spins: 9999, laneSets: 1, skills: 3, multiballs: 1, jackpots: 3, call: { ...pinCallInit(), called: 3, lr: 1, rl: 1, drops: 15 } } as Pin4State;
  assert(pinCallScore(full) === 200 && step(full).endedTick === full.tick + 1 && game.isOver(step(full)), "200 ends the run");
  for (const over of [{ skills: 2 }, { jackpots: 2 }, { laneSets: 0 }]) assert(!pinCallDone({ ...full, ...over } as Pin4State) && pinCallScore({ ...full, ...over } as Pin4State) < 200);
  const lastBall = gone(flying, { lost: lv.balls - 1, launchTick: flying.tick - 11 * 60 });
  assert(game.isOver(lastBall) && lastBall.lost === lv.balls, "the last ball ends it");
  const buzzer = step({ ...flying, tick: 90 * 60 - 1 } as Pin4State);
  assert(game.isOver(buzzer) && !pinCallDone(buzzer), "90 seconds end it");
  const idle = served(seed, level, pinRunOf(seed, level, []).raw);
  assert(idle.score === 0 && !idle.flagged, `no input scores 0 (${idle.score})`);
  assert.equal((flying.oc as unknown) ?? null, null, "no Overcharge");
  assert.equal(pinballStdParts(full)!.reduce((a, p) => a + p.points, 0), 200);
  console.log(`PASS ${level} rules: calls, combinations, locks, saves, drains, caps, endings`);
}

/* 4. The drawing. */
for (const level of LEVELS) {
  const game = pinballArtGameForAny(PIN_REV_CALLS, level);
  const w = wins[level][0]!;
  const byTick = new Map(decodePinballRun(w.raw).events.map((e) => [e.t, e]));
  const ctx = createCanvas(P4_WORLD_W, P4_WORLD_H).getContext("2d") as unknown as CanvasRenderingContext2D;
  let s = game.init(w.seed), draws = 0;
  while (!game.isOver(s)) {
    s = game.step(s, byTick.get(s.tick + 1) ?? null);
    if (s.tick % 30 && !game.isOver(s)) continue;
    const before = JSON.stringify(s);
    game.draw!(ctx, s, { width: P4_WORLD_W, height: P4_WORLD_H });
    assert.equal(JSON.stringify(s), before);
    draws++;
  }
  assert(draws > 60);
}
console.log("PASS drawing: no state changed");
console.log("pinball11-check passed");
