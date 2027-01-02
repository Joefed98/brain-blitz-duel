/**
 * cross19-check (no browser, under a minute): Spacewalk crossRev 19, the timetable (docs/arcade-standard/cross.md
 * "crossRev 19"). crossRev 18 keeps cross18-check, and section 3 proves the two play alike wherever no bridge lies.
 *
 *  1. The deal: rooms deal crossRev 19 (until crossRev 20, 2 Jan 2027: under the arcadePreDifficulty pin; arcade-difficulty-check cross) on its proved list with a 75 s clock (78 s with the grace); the crossPreTimetable
 *     pin deals crossRev 18 on its 90 s clock.
 *  2. Every dealt seed scores exactly 200 through the server's grade on its witness, held to the human limits, docking all
 *     five cargoes at open bays; at a person's pace only some orders meet them all; every bay can also be reached shut.
 *  3. The timetable: two openings a bay, dealt from the seed, shorter as the round goes on. Its bridge is real: a walker on
 *     it is safe on every row for as long as the bay is open, and at every other place and time plays exactly as crossRev 18.
 *  4. The rules: the bridge's cargo, the finished bay, docking open or shut, the parts, the endings, no farming.
 *  5. The words and the picture: the results, and the bridge drawn exactly as wide as the sim's.
 *
 *   bun scripts/cross19-check.ts [--full]
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { crossBay, crossCheckpoint, crossColumnCentreFp, crossGameFor, CROSS_CHECKPOINT_INTERVAL, CROSS_COLS, CROSS_HOP_TICKS, CROSS_INPUT_MOVE, type CrossState } from "../src/lib/arcade/cross";
import { bayWindowAt, bridgeAt, cargoOpenPoints, cargoScore, cargoTimetable, CROSS_REV_CARGO, CROSS_REV_TIMETABLE, CROSS_TIMETABLE_POINTS, CROSS_TIMETABLE_RUN_TICKS, CROSS_TIMETABLE_STD, type BayWindow } from "../src/lib/arcade/crossCargo";
import { CROSS_TIMETABLE_LEVELS } from "../src/lib/arcade/crossCargoTuning";
import { bridgeX, BRIDGE_W } from "../src/lib/arcade/crossDocks.renderer";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { decodeCrossRun, encodeCrossRun, replayCrossRun } from "../src/lib/duel/cross";
import { CROSS_TIMETABLE_DEALS } from "../src/lib/duel/crossTimetableDeals.server";
import { setDealPin, withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { CrossPuzzleData } from "../src/lib/duel/types";
import { LOOK_TICKS, playRoutes, routeTable, SWIPE_TICKS } from "./cross-cargo-routes";
import { LEVELS } from "./cross18-deal";
import { CROSS19_DEAL, dealSource, ORDERS_MAX, ordersThatMeet, readWins, REST_TICKS } from "./cross19-deal";
import { dealAt } from "./level-tune";

setDealPin("arcadePreDifficulty", true); // crossRev 20 is dealt since 2 Jan 2027
const FULL = process.argv.includes("--full") || !!process.env["CHECKS_FULL"];
const wins = readWins();
const P = CROSS_TIMETABLE_POINTS;
assert.equal(CROSS_TIMETABLE_STD.parts.reduce((a, p) => a + p.max, 0), 200);
assert.equal(5 * P.dock + cargoOpenPoints(5) + 10 * P.deck + 5 * P.clean + P.speed, 200);

/* 1. The deal. */
assert.equal(readFileSync(CROSS19_DEAL, "utf8"), dealSource(wins), "the deal is what its witnesses build");
for (const level of LEVELS) {
  assert(new Set(CROSS_TIMETABLE_DEALS[level]).size >= 100, `${level}: at least 100 seeds`);
  const puzzle = dealAt("cross", level, 11) as CrossPuzzleData;
  assert.equal(puzzle.crossRev, CROSS_REV_TIMETABLE);
  assert(CROSS_TIMETABLE_DEALS[level].includes(puzzle.seed));
  assert.equal(puzzleTimeLimitMs(puzzle), 78_000);
  for (const [pin, rev, ms] of [["crossPreTimetable", CROSS_REV_CARGO, 93_000], ["crossPreCargo", 17, 63_000]] as [DealPin, number, number][]) {
    const old = withDealOptions({ pins: [pin] }, () => dealAt("cross", level, 11)) as CrossPuzzleData;
    assert(old.crossRev === rev && puzzleTimeLimitMs(old) === ms, `${pin}: crossRev ${old.crossRev}, ${puzzleTimeLimitMs(old)} ms`);
  }
}
console.log("PASS deal: crossRev 19 on its proved list, 78 s; crossRev 18 and 17 under their pins with their own clocks");

/* 2. Every seed's witness. */
assert(LOOK_TICKS * 1000 >= 250 * 60 && SWIPE_TICKS * 1000 >= 150 * 60, "the routes keep the human limits");
for (const level of LEVELS) {
  const base = dealAt("cross", level, 0) as CrossPuzzleData;
  const game = crossGameFor(CROSS_REV_TIMETABLE, level);
  let slowest = 0;
  for (const { seed, raw } of wins[level]) {
    const g = gradeAnswer({ ...base, seed }, raw, 0);
    assert(g.score === 200 && g.isCorrect && g.extra?.["flagged"] === false, `${level} ${seed}: ${g.score}`);
    assert(g.extra["crossings"] === 5 && g.extra["openBays"] === 5 && g.extra["clean"] === 5 && g.extra["livesLost"] === 0 && g.extra["firstDecks"] === 5 && g.extra["cargoDecks"] === 5 && g.extra["speed"] === P.speed);
    const ev = decodeCrossRun(raw).events;
    assert(ev[0]!.t > LOOK_TICKS && ev.every((e, i) => !i || e.t - ev[i - 1]!.t >= SWIPE_TICKS), `${level} ${seed}: input pace`);
    slowest = Math.max(slowest, Number(g.extra["endedSeconds"]));
    const meet = ordersThatMeet((game.init(seed) as CrossState).timetable!);
    assert(meet >= 1 && meet <= ORDERS_MAX, `${level} ${seed}: ${meet} orders meet every opening`);
  }
  // Taking no notice of the timetable: every bay in reach on every crossing, and never more than the parts without open bays.
  const sample = FULL ? wins[level] : wins[level].slice(0, 4);
  let open = 0;
  let missed = 0;
  for (const { seed } of sample) {
    const table = routeTable(seed, level);
    assert(table.flat().every(Boolean), `${level} ${seed}: a bay out of reach`);
    for (const order of [[0, 1, 2, 3, 4], [4, 2, 0, 3, 1], [2, 1, 4, 0, 3]]) {
      const run = playRoutes(seed, level, order.map((bay, k) => table[k]![bay]!), LOOK_TICKS, CROSS_REV_TIMETABLE);
      const n = run.state.cargo!.open!;
      if (run.state.crossings < 5) continue;
      open += n;
      missed += 5 - n;
      assert(run.score <= 115 + cargoOpenPoints(n), `${level} ${seed} order ${order}: ${run.score} with ${n} open`);
    }
  }
  assert(missed > open, `${level}: an order picked without the timetable met ${open} openings and missed ${missed}`);
  console.log(`PASS ${level}: ${wins[level].length} of ${wins[level].length} dealt seeds score 200 through the server, slowest in ${slowest} s; blind orders met ${open} openings of ${open + missed}`);
}

/* 3. The timetable and its bridges. */
const colOf = (bay: number) => Array.from({ length: CROSS_COLS }, (_, i) => i).filter((c) => crossBay(c, 0) === bay);
const hurtOver = (level: (typeof LEVELS)[number], from: CrossState, row: number, col: number, start: number, end: number, carrying = -1): boolean => {
  const game = crossGameFor(CROSS_REV_TIMETABLE, level);
  let s: CrossState = { ...from, tick: start - 1, lane: row, col, drift: 0, hop: 0, pauseUntil: 0, crossStart: 0, cargo: { ...from.cargo!, carrying } };
  while (s.tick < end - 1) {
    s = game.step(s, null) as CrossState;
    if (s.lives < from.lives) return true;
    // A ship carried them off.
    if (s.lane === row && s.col !== col && carrying >= 0) return false;
  }
  return false;
};
for (const level of LEVELS) {
  const game = crossGameFor(CROSS_REV_TIMETABLE, level);
  const was = crossGameFor(CROSS_REV_CARGO, level);
  const lv = CROSS_TIMETABLE_LEVELS[level];
  let savedByBridge = 0;
  for (const { seed } of FULL ? wins[level] : wins[level].slice(0, 6)) {
    const s0 = game.init(seed) as CrossState;
    const v18 = was.init(seed) as CrossState;
    assert(v18.timetable === undefined && v18.cargo!.open === undefined, "crossRev 18 has no timetable");
    assert.deepEqual(s0.courses, v18.courses, "crossRev 18's crossings");
    assert.deepEqual(s0.timetable, cargoTimetable(v18.rng, level).windows, "the timetable comes from the seed");
    for (let bay = 0; bay < 5; bay++) {
      const [a, b] = s0.timetable!.filter((w) => w.bay === bay) as [BayWindow, BayWindow];
      assert(b && s0.timetable!.length === 10 && b.from - a.to >= REST_TICKS, `${level} ${seed}: bay ${bay} opens twice`);
    }
    s0.timetable!.forEach((w, i, all) => {
      const long = w.to - w.from;
      assert(long >= lv.openTicks[1] && long <= lv.openTicks[0] && long >= 360 && long <= 780, `${level} ${seed}: open for ${long} ticks`);
      assert(!i || long <= all[i - 1]!.to - all[i - 1]!.from, "an opening is never longer than the one before");
    });
    for (const w of s0.timetable!) {
      if (w.from >= CROSS_TIMETABLE_RUN_TICKS) continue;
      const end = Math.min(w.to, CROSS_TIMETABLE_RUN_TICKS);
      for (const row of [1, 2, 3, 5, 6, 7, 8, 10, 11, 12])
        for (const col of colOf(w.bay)) {
          assert(!hurtOver(level, s0, row, col, w.from, end), `${level} ${seed}: hurt on bay ${w.bay}'s bridge, row ${row}`);
          // The same place without the bridge: the bay already has its cargo.
          if (hurtOver(level, { ...s0, cargo: { ...s0.cargo!, bays: 1 << w.bay } }, row, col, w.from, end)) savedByBridge++;
        }
    }
    // Off every bridge a round goes as crossRev 18's: the same walk, tick for tick, up to the first step on one.
    let x = s0;
    let y = v18;
    for (let t = 1; t < 1500; t++) {
      const e: ArcadeInputEvent | null = t % 23 === 0 ? { t, k: CROSS_INPUT_MOVE, a: [0, 0, 3, 0, 2, 1][Math.floor(t / 23) % 6]!, b: 0, c: 0, d: 0 } : null;
      x = game.step(x, e) as CrossState;
      y = was.step(y, e) as CrossState;
      if (bridgeAt(x.timetable, x.cargo!.bays, x.col, x.drift ?? 0, x.tick) >= 0) break;
      assert(x.lane === y.lane && x.col === y.col && x.drift === y.drift && x.lives === y.lives && x.cargo!.carrying === y.cargo!.carrying && x.hop === y.hop, `${level} ${seed}: tick ${t} differs from crossRev 18`);
    }
  }
  assert(savedByBridge > 50, `${level}: without the bridges the same places are deadly (${savedByBridge})`);
}
console.log("PASS timetable: two openings a bay, shorter as the round goes on; every bridge safe for as long as it lies, crossRev 18's play off them");

/* 4. The rules. */
const move = (t: number, a: number): ArcadeInputEvent => ({ t, k: CROSS_INPUT_MOVE, a, b: 0, c: 0, d: 0 });
for (const level of LEVELS) {
  const game = crossGameFor(CROSS_REV_TIMETABLE, level);
  const { seed, raw } = wins[level][0]!;
  const s0 = game.init(seed) as CrossState;
  const w = s0.timetable![0]!;
  const col = colOf(w.bay)[0]!;
  const other = (w.bay + 1) % 5;
  const stand = (carrying: number, bays = 0): CrossState => ({ ...s0, tick: w.from, lane: 6, col, drift: 0, cargo: { ...s0.cargo!, carrying, bays, protectUntil: 1e9 } });
  // Empty-handed on the bridge: stands still, and takes that bay's cargo and no other.
  let s = stand(-1);
  while (s.tick < w.to - 1 && s.cargo!.carrying < 0) {
    s = game.step(s, null) as CrossState;
    assert(s.col === col && s.drift === 0 && !s.riding, "a walker with no cargo stands still on a bridge");
  }
  assert(s.cargo!.carrying === w.bay || s.cargo!.carrying === -1, "a bridge hands over only its own bay's cargo");
  // Its own cargo in hand: stands still. Another bay's: a ship carries them on.
  for (const [carrying, still] of [[w.bay, true], [other, false]] as const) {
    s = stand(carrying);
    let rode = false;
    while (s.tick < w.to - 1 && s.col === col && s.lane === 6) {
      s = game.step(s, null) as CrossState;
      rode ||= !!s.riding;
    }
    assert.equal(!rode, still, `${level}: ${still ? "the cargo's own bridge holds them" : "a ship passes on with another bay's cargo"}`);
  }
  // A bay with its cargo has no bridge.
  assert(bridgeAt(s0.timetable, 0, col, 0, w.from) === w.bay && bridgeAt(s0.timetable, 1 << w.bay, col, 0, w.from) === -1 && bridgeAt(s0.timetable, 0, col, 0, w.to) !== w.bay);
  // Docking: the open bay's points if the bay was open as the last hop set off, whichever way it is when they land.
  const dock = (set: number) => {
    let d = game.step({ ...stand(w.bay), tick: set - 1, lane: 12 }, move(set, 0)) as CrossState;
    while (d.crossings === 0 && d.tick < set + CROSS_HOP_TICKS + 2) d = game.step(d, null) as CrossState;
    assert(d.crossings === 1, "docked");
    return d;
  };
  for (const [set, open] of [[w.from - 1, 0], [w.from, 1], [w.to - 1, 1], [w.to, bayWindowAt(s0.timetable, w.bay, w.to) ? 1 : 0]] as const) {
    const d = dock(set);
    assert.equal(d.cargo!.open, open, `${level}: setting off at ${set} for an opening ${w.from} to ${w.to}`);
    assert.equal(cargoScore(d).core, P.dock);
  }
  assert.equal(game.score(dock(w.from)) - game.score(dock(w.from - 1)), P.open[0]);
  // The witness: never loses points; the clock and the endings.
  const ev = new Map(decodeCrossRun(raw).events.map((e) => [e.t, e]));
  s = s0;
  let last = 0;
  let deck: CrossState | null = null;
  while (!game.isOver(s)) {
    s = game.step(s, ev.get(s.tick + 1) ?? null) as CrossState;
    assert(game.score(s) >= last, "a clean run never loses points");
    last = game.score(s);
    if (s.crossings === 1 && s.lane === 9 && !deck) deck = s;
  }
  const idle = replayCrossRun(seed, "", CROSS_REV_TIMETABLE, level);
  assert(idle.score === 0 && idle.replayTick === CROSS_TIMETABLE_RUN_TICKS && !idle.survived);
  // Decks pay once a journey, however often they are stepped on, with or without a bridge.
  assert(deck);
  let farm: CrossState = deck;
  for (let i = 0; i < 6; i++) farm = game.step({ ...farm, lane: i % 2 ? 9 : 4, hop: 0, pauseUntil: 0 }, null) as CrossState;
  assert(farm.lives === deck.lives && game.score(farm) === game.score(deck), "no points for going back and forth");
  // Swiping up without looking, through the server.
  const reckless: number[] = [];
  for (const { seed: at } of wins[level].slice(0, 12)) {
    let r0 = game.init(at) as CrossState;
    const log: ArcadeInputEvent[] = [], checkpoints = [];
    while (!game.isOver(r0)) {
      const e = r0.hop === 0 && r0.tick >= r0.pauseUntil ? move(r0.tick + 1, 0) : null;
      if (e) log.push(e);
      r0 = game.step(r0, e) as CrossState;
      if (r0.tick % CROSS_CHECKPOINT_INTERVAL === 0) checkpoints.push(crossCheckpoint(r0));
    }
    const r = replayCrossRun(at, encodeCrossRun({ seed: at, claimedScore: game.score(r0), events: log, endTick: r0.tick, checkpoints }), CROSS_REV_TIMETABLE, level);
    assert(!r.flagged && r.score === game.score(r0), `${level}: ${r.reason}`);
    reckless.push(r.score);
  }
  reckless.sort((a, b) => a - b);
  assert(reckless[6]! <= 60, `${level}: swiping up without looking scores ${reckless.join()}`);
  console.log(`PASS ${level} rules: bridges, cargo, docking, endings (swiping up without looking: middle ${reckless[6]}, best ${reckless.at(-1)})`);
}

/* 5. The words and the picture. */
{
  const base = dealAt("cross", "normal", 0) as CrossPuzzleData;
  const { seed, raw } = wins.normal[0]!;
  const reveal = gradeAnswer({ ...base, seed }, raw, 0).extra!["reveal"] as { lines: string[]; tiles: { label: string; value: string }[]; outcome: string };
  assert(reveal.lines[0] === "5 of 5 deliveries → 50" && reveal.lines.at(-1) === "Total → 200" && reveal.outcome === "finish" && reveal.tiles.some((t) => t.label === "Open bays" && t.value === "5 / 5"), `results ${JSON.stringify(reveal)}`);
  for (let bay = 0; bay < 5; bay++) {
    const at: number[] = [];
    for (let d = -40 * 256; d <= 360 * 256; d += 32) if (crossBay(0, d) === bay) at.push((crossColumnCentreFp(0) + d) / 256);
    assert(Math.abs(Math.min(...at) - bridgeX(bay)) <= 1 && Math.abs(Math.max(...at) - bridgeX(bay) - BRIDGE_W) <= 1, `bay ${bay}'s bridge is drawn where the sim has it`);
  }
}
console.log("PASS results and picture: the parts' lines, and each bridge drawn within 1 px of the sim's");
console.log("cross19-check passed");
