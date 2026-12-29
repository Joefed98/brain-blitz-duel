/**
 * cross18-check (no browser, about 20 s): Spacewalk crossRev 18, the cargo run (docs/gameplay/games/cross.md,
 * docs/arcade-standard/cross.md "crossRev 18").
 *
 *  1. The deal: rooms dealt crossRev 18 on its proved list with its own 90 s clock (the crossPreTimetable pin since
 *     crossRev 19, 26 Dec 2026); the pins deal the older stamps.
 *  2. Every dealt seed at every level: the witness scores 200 through the server's grade, inside human input limits.
 *  3. Every delivery order: on every crossing a person can dock at every bay, boarding its own ship first.
 *  4. The rules: cargo, finished bays, both decks, damage, respawn, protection, the running clock and the three endings.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { crossGameFor, crossBay, crossCheckpoint, CROSS_CHECKPOINT_INTERVAL, CROSS_INPUT_MOVE, CROSS_KIND_BUS, crossLivesOf, type CrossState } from "../src/lib/arcade/cross";
import { cargoScore, cargoShipAt, CROSS_CARGO_RUN_TICKS, CROSS_CARGO_STD, CROSS_REV_CARGO } from "../src/lib/arcade/crossCargo";
import { CROSS_CARGO_LEVELS, CROSS_CARGO_TUNING } from "../src/lib/arcade/crossCargoTuning";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { decodeCrossRun, encodeCrossRun, replayCrossRun } from "../src/lib/duel/cross";
import { CROSS_CARGO_DEALS } from "../src/lib/duel/crossCargoDeals.server";
import { withDealOptions, type DealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import type { CrossPuzzleData } from "../src/lib/duel/types";
import { LOOK_TICKS, playRoutes, routeTable, SWIPE_TICKS } from "./cross-cargo-routes";
import { CROSS18_DEAL, dealSource, LEVELS, readWins } from "./cross18-deal";
import { dealAt } from "./level-tune";

const wins = readWins();
assert.equal(CROSS_CARGO_STD.parts.reduce((a, p) => a + p.max, 0), 200);

/* 1. The deal. */
assert.equal(readFileSync(CROSS18_DEAL, "utf8"), dealSource(wins), "the deal is what its witnesses build");
for (const level of LEVELS) {
  const puzzle = withDealOptions({ pins: ["crossPreTimetable"] }, () => dealAt("cross", level, 11)) as CrossPuzzleData; // crossRev 19 since 26 Dec 2026 (was: no pin)
  assert.equal(puzzle.crossRev, CROSS_REV_CARGO);
  assert(CROSS_CARGO_DEALS[level].includes(puzzle.seed));
  assert.equal(puzzleTimeLimitMs(puzzle), 93_000);
  for (const [pin, rev] of [["crossPreCargo", 17], ["crossPreFast", 16]] as [DealPin, number][])
    assert.equal((withDealOptions({ pins: [pin] }, () => dealAt("cross", level, 11)) as CrossPuzzleData).crossRev, rev);
}
console.log("PASS deal: crossRev 18 on its proved list, 93 s, older stamps under their pins");

/* 2 and 3. Every seed's witness, and every bay on every crossing. */
assert(LOOK_TICKS * 1000 >= 250 * 60 && SWIPE_TICKS * 1000 >= 150 * 60, "the routes keep the human limits");
for (const level of LEVELS) {
  const base = withDealOptions({ pins: ["crossPreTimetable"] }, () => dealAt("cross", level, 0)) as CrossPuzzleData; // crossRev 19 since 26 Dec 2026 (was: no pin)
  let slowest = 0;
  for (const { seed, raw } of wins[level]) {
    const g = gradeAnswer({ ...base, seed }, raw, 0);
    assert(g.score === 200 && g.isCorrect && g.extra?.["flagged"] === false, `${level} ${seed}: ${g.score}`);
    assert(g.extra["crossings"] === 5 && g.extra["clean"] === 5 && g.extra["livesLost"] === 0 && g.extra["firstDecks"] === 5 && g.extra["cargoDecks"] === 5 && g.extra["speed"] === 30);
    const reveal = g.extra["reveal"] as { lines: string[]; tiles: { label: string; value: string }[]; outcome: string };
    assert(reveal.lines[0] === "5 of 5 deliveries → 100" && reveal.lines.at(-1) === "Total → 200" && reveal.tiles[0]!.value === "5 / 5" && reveal.outcome === "finish", `${level} ${seed}: results ${JSON.stringify(reveal)}`);
    const ev = decodeCrossRun(raw).events;
    assert(ev[0]!.t > LOOK_TICKS && ev.every((e, i) => !i || e.t - ev[i - 1]!.t >= SWIPE_TICKS), `${level} ${seed}: input pace`);
    slowest = Math.max(slowest, Number(g.extra["endedSeconds"]));
  }
  const sample = process.env.CHECKS_FULL ? wins[level] : wins[level].slice(0, 12);
  for (const { seed } of sample) {
    const table = routeTable(seed, level);
    assert(table.flat().every(Boolean), `${level} ${seed}: a bay out of reach`);
    // Two very different orders, played whole on the real sim.
    for (const order of [[0, 1, 2, 3, 4], [4, 2, 0, 3, 1]]) {
      const run = playRoutes(seed, level, order.map((bay, k) => table[k]![bay]!));
      assert(run.state.crossings === 5 && run.state.clean === 5 && run.score >= 170, `${level} ${seed} order ${order}: ${run.score}`);
      assert.equal(run.state.cargo!.order, order.reduce((a, b) => a * 6 + b + 1, 0));
    }
  }
  console.log(`PASS ${level}: ${wins[level].length} of ${wins[level].length} dealt seeds score 200 through the server, slowest in ${slowest} s; every bay reached on every crossing of ${sample.length} seeds`);
}

/* 4. The rules. */
const move = (t: number, a: number): ArcadeInputEvent => ({ t, k: CROSS_INPUT_MOVE, a, b: 0, c: 0, d: 0 });
for (const level of LEVELS) {
  const game = crossGameFor(CROSS_REV_CARGO, level);
  const { seed, raw } = wins[level][0]!;
  const ev = new Map(decodeCrossRun(raw).events.map((e) => [e.t, e]));
  let s = game.init(seed) as CrossState;
  const lives = CROSS_CARGO_LEVELS[level].lives;
  assert(s.lives === lives && crossLivesOf(s) === lives);
  let last = 0, riding: CrossState | null = null, deck: CrossState | null = null;
  while (!game.isOver(s)) {
    const before = s;
    s = game.step(s, ev.get(s.tick + 1) ?? null) as CrossState;
    assert(game.score(s) >= last, "a clean run never loses points");
    last = game.score(s);
    if (before.cargo!.carrying >= 0 && s.crossings === before.crossings) assert.equal(s.cargo!.carrying, before.cargo!.carrying, "cargo is kept until docked");
    if (s.crossings === 1 && s.riding && !riding && s.cargo!.carrying >= 0) riding = s;
    if (s.crossings === 1 && s.lane === 9 && !deck) deck = s;
  }
  // Finished bays' ships are transport only.
  assert(riding && deck);
  const lane = game.init(seed).courses[1]!.lanes[riding.lane - 1]!;
  assert(lane.kind === CROSS_KIND_BUS && !(deck.cargo!.bays & (1 << deck.cargo!.carrying)), "cargo is never for a finished bay");
  const x = (s0: CrossState) => (s0.col + 1) * 26 * 256 + 13 * 256 + (s0.drift ?? 0);
  const done = { ...riding, cargo: { ...riding.cargo!, carrying: -1, bays: 1 << cargoShipAt(lane, x(riding), riding.tick - riding.crossStart) } };
  assert.equal((game.step(done, null) as CrossState).cargo!.carrying, -1, "a finished bay's ship gives no cargo");
  // Only the cargo's own bay takes the last hop.
  for (let bay = 0; bay < 5; bay++) {
    const col = Array.from({ length: 13 }, (_, i) => i).find((c) => crossBay(c, 0) === bay)!;
    const at = game.step({ ...deck, lane: 12, col, drift: 0, hop: 0, pauseUntil: 0, cargo: { ...deck.cargo!, protectUntil: 1e9 } }, move(deck.tick + 1, 0)) as CrossState;
    assert.equal(at.hop > 0, bay === deck.cargo!.carrying, "the last hop goes only into the cargo's bay");
  }
  // Hits: traffic, and open space. Back to the latest safe deck, cargo and decks kept, the clock running.
  for (const [row, protect] of [[10, 0], [6, 1e9]] as const) {
    let hit: CrossState | null = null;
    for (let col = 0; col < 13 && !hit; col++)
      for (let wait = 0; wait < 600 && !hit; wait++) {
        const r = game.step({ ...deck, tick: deck.tick + wait, lane: row, col, drift: 0, hop: 0, pauseUntil: 0, cargo: { ...deck.cargo!, protectUntil: protect } }, null) as CrossState;
        if (r.lives < deck.lives) hit = r;
      }
    assert(hit, `${level}: row ${row} can take a life`);
    assert(hit.lane === 9 && hit.cargo!.carrying === deck.cargo!.carrying && hit.cargo!.second === deck.cargo!.second && hit.crossings === deck.crossings && hit.crossStart === deck.crossStart);
    assert.equal(hit.cargo!.protectUntil - hit.tick, CROSS_CARGO_TUNING.waitTicks + CROSS_CARGO_TUNING.protectTicks);
    assert.equal((game.step(hit, null) as CrossState).tick, hit.tick + 1);
    const end = game.step({ ...hit, lane: row, lives: 1, pauseUntil: 0, col: hit.col, drift: 0 }, null) as CrossState;
    assert(end.lives === 1 || end.dead);
  }
  // Decks pay once a journey, however often they are stepped on.
  let farm = deck;
  for (let i = 0; i < 6; i++) farm = game.step({ ...farm, lane: i % 2 ? 9 : 4, hop: 0, pauseUntil: 0 }, null) as CrossState;
  assert(farm.cargo!.first === deck.cargo!.first && farm.cargo!.second === deck.cargo!.second, "no points for going back and forth");
  // The final life ends the run; so does the clock; an untouched run scores 0; nothing is charged for a hit but its own part.
  const idle = replayCrossRun(seed, "", CROSS_REV_CARGO, level);
  assert(idle.score === 0 && idle.replayTick === CROSS_CARGO_RUN_TICKS && !idle.survived);
  let reckless = game.init(seed) as CrossState;
  const log: ArcadeInputEvent[] = [], checkpoints = [];
  while (!game.isOver(reckless)) {
    const e = reckless.hop === 0 && reckless.tick >= reckless.pauseUntil ? move(reckless.tick + 1, 0) : null;
    if (e) log.push(e);
    reckless = game.step(reckless, e) as CrossState;
    if (reckless.tick % CROSS_CHECKPOINT_INTERVAL === 0) checkpoints.push(crossCheckpoint(reckless));
  }
  const parts = cargoScore(reckless);
  const r = replayCrossRun(seed, encodeCrossRun({ seed, claimedScore: game.score(reckless), events: log, endTick: reckless.tick, checkpoints }), CROSS_REV_CARGO, level);
  assert(!r.flagged && r.score === game.score(reckless) && r.score < 200 && parts.penalty === 0 && (reckless.crossings === 5 || parts.features["speed"] === 0), `${level}: ${r.reason}`);
  console.log(`PASS ${level} rules: cargo, bays, decks, hits, endings (swiping up without looking scores ${r.score})`);
}
console.log("cross18-check passed");
