/**
 * slipstream-v2-check (22 Dec 2026, the agreed gameplay decisions; docs/gameplay/games/slipstream.md,
 * docs/arcade-standard/slipstream.md "slipstreamRev 2"): Slipstream slipstreamRev 2.
 *
 *  1. Every dealt deal reaches 200: the stored proof plan of every seed at every level (slipstream-witness-v2.ts) is ridden
 *     through the sim, encoded as the phone encodes it and graded by gradeAnswer, unflagged, before the fastest rival.
 *  2. The deal: slipstreamRev 2 at every level from the same proved lists; slipstreamPreAgreed deals slipstreamRev 1.
 *  3. The levels: only the starting energy moves, to Normal's on Hard and Expert; the rivals' race is slipstreamRev 1's.
 *  4. The score: 0-149 by distance, 150 at the line, up to 50 on time; a later finish never scores more; a rival beaten,
 *     drafting and technique add nothing.
 *  5. slipstreamRev 1 replays as it was, and a run does not pass as the other revision's where their energy differs.
 *  6. The buzzer: an unfinished race scores its distance, an untouched run 0, a played one at least 1.
 *  7. The final sprint estimate: sprinting from the tick it first says so lasts to the line, a sprint from well before does not.
 *  8. The words: the help, the intro line and the results are slipstreamRev 2's.
 */
import {
  slipstreamGameFor, slipstreamInit, slipstreamLevelRules, slipstreamRivals, slipstreamSprintNeed, slipstreamStdParts, slipstreamStdSpecFor, slipstreamTargetTick,
  SLIPSTREAM_LEVELS, SLIPSTREAM_REV_DEALT, SLIPSTREAM_V2_STD_SPEC, SLIPSTREAM_V2_TRIAL, SS_DIST, SS_INPUT_RIDE, SS_RUN_TICKS, type SlipstreamState,
} from "../src/lib/arcade/slipstream";
import type { ArcadeInputEvent } from "../src/lib/arcade/engine";
import { setDealPin } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { INTRO_SCORE } from "../src/lib/duel/introScore";
import { SLIPSTREAM_DEALS } from "../src/lib/duel/slipstreamDeal.server";
import { slipstreamDealOf } from "../src/lib/duel/slipstream";
import type { SlipstreamPuzzleData } from "../src/lib/duel/types";
import { slipstreamPuzzleParts } from "../src/puzzles/slipstream";
import { dealAt } from "./level-tune";
import { slipstreamEncodeAndReplay, slipstreamRideEvents } from "./slipstream-oracle";
import { planOf, readWitness } from "./slipstream-witness-v2";

let passes = 0;
let failures = 0;
const ok = (cond: boolean, label: string): void => {
  if (cond) passes++;
  else {
    failures++;
    console.log(`  FAIL: ${label}`);
  }
};
const LEVELS = ["easy", "normal", "hard", "expert"] as const;
const pts = (s: SlipstreamState) => Object.fromEntries(slipstreamStdParts(s)!.map((p) => [p.key, p.points]));
const g2 = slipstreamGameFor("normal", 2);

/* 1 and 2. The deals, at 200. */
const witness = readWitness();
const oldDive = setDealPin("slipstreamPreDive", true);
const puzzles = Object.fromEntries(LEVELS.map((l) => [l, dealAt("slipstream", l, 0) as SlipstreamPuzzleData])) as Record<(typeof LEVELS)[number], SlipstreamPuzzleData>;
setDealPin("slipstreamPreDive", oldDive);
for (const l of LEVELS) {
  const p = puzzles[l];
  ok(SLIPSTREAM_REV_DEALT === 4 && p.slipstreamRev === 2 && SLIPSTREAM_DEALS[l].includes(p.seed) && (l === "normal" ? !("level" in p) : p.level === l) && slipstreamDealOf(p) === p, `${l}: rooms deal slipstreamRev 2 from the level's proved list`);
  ok(JSON.stringify(witness[l].map((r) => r[0])) === JSON.stringify(SLIPSTREAM_DEALS[l]), `${l}: a proof for every dealt seed`);
  let full = 0;
  let first = 0;
  let quickest = Infinity;
  for (const row of witness[l]) {
    const seed = row[0]!;
    const { events } = slipstreamRideEvents(seed, planOf(row), l, 2);
    const { raw, live, result } = slipstreamEncodeAndReplay(seed, events, l, 2);
    if (live.beaten === 31 && live.endTick < live.rivals.first) first++;
    quickest = Math.min(quickest, live.endTick);
    if (gradeAnswer({ ...p, seed }, raw, 0).score === 200 && !result.flagged) full++;
  }
  ok(full === SLIPSTREAM_DEALS[l].length, `${l}: ${full} of ${SLIPSTREAM_DEALS[l].length} dealt seeds at 200 through the server`);
  ok(first === full, `${l}: every 200 crosses before the fastest rival`);
  console.log(`  ${l.padEnd(7)} ${full} seeds at 200, the quickest in ${(quickest / 60).toFixed(1)} s of 75`);
}
{
  const was = setDealPin("slipstreamPreAgreed", true);
  const n = dealAt("slipstream", "normal", 0) as SlipstreamPuzzleData;
  const h = dealAt("slipstream", "hard", 0) as SlipstreamPuzzleData;
  ok(n.slipstreamRev === 1 && h.slipstreamRev === 1 && n.seed === puzzles.normal.seed && h.seed === puzzles.hard.seed, "slipstreamPreAgreed deals slipstreamRev 1 on the same seeds");
  setDealPin("slipstreamPreAgreed", was);
}

/* 3. The levels. */
for (const l of LEVELS) {
  const { eStart, ...rest } = slipstreamLevelRules(l, 2);
  const { eStart: before, ...old } = SLIPSTREAM_LEVELS[l];
  ok(JSON.stringify(rest) === JSON.stringify(old) && slipstreamLevelRules(l, 1) === SLIPSTREAM_LEVELS[l], `${l}: nothing but the starting energy differs from slipstreamRev 1`);
  ok(eStart === SLIPSTREAM_V2_TRIAL.eStart[l] && (l === "hard" || l === "expert" ? eStart === SLIPSTREAM_LEVELS.normal.eStart && eStart > before : eStart === before), `${l}: starts with ${eStart} (${before} before)`);
  const seed = SLIPSTREAM_DEALS[l][5]!;
  ok(slipstreamInit(seed, l, 2).rivals === slipstreamRivals(seed, l) && slipstreamInit(seed, l, 1).rivals === slipstreamRivals(seed, l), `${l}: the rivals ride the same race on both revisions`);
}

/* 4. The score. */
{
  ok(SLIPSTREAM_V2_STD_SPEC.parts.map((p) => `${p.key}:${p.max}`).join() === "core:150,time:50" && slipstreamStdSpecFor(2) === SLIPSTREAM_V2_STD_SPEC && slipstreamStdSpecFor(3)?.rev === 3 && slipstreamStdSpecFor(4)?.rev === 4 && slipstreamStdSpecFor(5) === null, "the parts are the race 150 and the finish time 50");
  for (const seed of SLIPSTREAM_DEALS.normal.slice(0, 5)) {
    const base = g2.init(seed);
    const fin = (t: number, over: Partial<SlipstreamState> = {}): SlipstreamState => ({ ...base, acted: 1, pos: SS_DIST, tick: t, ended: 1, endTick: t, ...over });
    const target = slipstreamTargetTick(base);
    ok(g2.score(fin(target)) === 200 && g2.score(fin(target - 300)) === 200 && g2.score(fin(target + 12)) < 200 && base.rivals.first === target + 1, `seed ${seed}: 200 for crossing before the fastest rival, and not after`);
    let falls = true;
    for (let t = target - 60; t < SS_RUN_TICKS; t++) if (g2.score(fin(t + 1)) > g2.score(fin(t)) || g2.score(fin(t)) < 150) falls = false;
    ok(falls, `seed ${seed}: a later finish never scores more, any finish at least 150`);
    ok(g2.score(fin(target + 100)) === g2.score(fin(target + 100, { beaten: 31, passed: 31, draftTicks: 3000, slings: 5, swoops: 6, covers: 4 })), `seed ${seed}: rivals beaten, drafting and technique score nothing`);
  }
  const base = g2.init(SLIPSTREAM_DEALS.normal[0]!);
  let line = true;
  for (let pos = 0; pos < SS_DIST; pos += 997) if (pts({ ...base, acted: 1, pos })["core"] !== Math.floor((149 * pos) / SS_DIST) || pts({ ...base, acted: 1, pos })["time"] !== 0) line = false;
  ok(line && pts({ ...base, acted: 1, pos: SS_DIST - 1 })["core"] === 148, "unfinished: up to 149 by distance, in a straight line, and no time");
}

/* 5. The revisions apart. */
{
  const [seed] = SLIPSTREAM_DEALS.expert;
  const { events } = slipstreamRideEvents(seed!, planOf(witness.expert[0]!), "expert", 2);
  const two = slipstreamEncodeAndReplay(seed!, events, "expert", 2);
  const { replaySlipstreamRun } = await import("../src/lib/duel/slipstream");
  ok(replaySlipstreamRun(seed!, two.raw, "expert", 1).flagged && replaySlipstreamRun(seed!, two.raw, "expert").flagged, "an Expert run on slipstreamRev 2 does not pass as slipstreamRev 1's");
  const one = slipstreamEncodeAndReplay(SLIPSTREAM_DEALS.normal[0]!, events, "normal", 1).live;
  const same = slipstreamEncodeAndReplay(SLIPSTREAM_DEALS.normal[0]!, events, "normal", 2).live;
  ok(one.pos === same.pos && one.endTick === same.endTick && one.energy === same.energy && one.beaten === same.beaten && slipstreamStdParts(one)!.length === 4 && slipstreamStdParts(same)!.length === 2, "at Normal the same log rides the same race on both, scored on each one's own parts");
}

/* 6. The buzzer. */
{
  const seed = SLIPSTREAM_DEALS.normal[1]!;
  ok(slipstreamEncodeAndReplay(seed, [], "normal", 2).result.score === 0, "an untouched run is 0, though the bike rolls on");
  const start = g2.init(seed);
  const late = g2.step({ ...start, tick: SS_RUN_TICKS - 1, pos: Math.floor(SS_DIST * 0.6), acted: 1 }, null);
  ok(late.ended === 2 && g2.score(late) === Math.floor((149 * late.pos) / SS_DIST) && g2.score(late) > 80, `an unfinished race scores its distance (${g2.score(late)})`);
  ok(g2.score({ ...start, acted: 1 }) === 1, "a played run is at least 1");
}

/* 7. The final sprint estimate. */
{
  const flat = (from: number, energy: number) => {
    // Alone on the track (the rivals long gone), at a full sprint's speed, in the inside lane.
    const base = g2.init(SLIPSTREAM_DEALS.normal[2]!);
    let s: SlipstreamState = { ...base, tick: 4000, pos: from, v: base.lv.sprint, energy, acted: 1, sprint: 1 };
    while (!g2.isOver(s) && s.energy > 0) s = g2.step(s, null);
    return s;
  };
  for (const energy of [150, 400, 700, 1000]) {
    let from = SS_DIST;
    while (from > 0 && slipstreamSprintNeed({ pos: from - 64, lv: SLIPSTREAM_LEVELS.normal }) <= energy) from -= 64;
    const lasts = flat(from, energy);
    ok(lasts.ended === 1, `energy ${energy}: a sprint held from where the mark is reached (${((SS_DIST - from) / 256).toFixed(0)} m out) lasts to the line`);
    ok(flat(from - 6 * 256, energy).ended !== 1, `energy ${energy}: from 6 m further out it does not`);
  }
  const need: ArcadeInputEvent = { t: 1, k: SS_INPUT_RIDE, a: 1, b: 0, c: 0, d: 0 };
  ok(g2.step(g2.init(1), need).sprint === 1 && slipstreamSprintNeed({ pos: SS_DIST, lv: SLIPSTREAM_LEVELS.normal }) === 0, "at the line it needs nothing");
}

/* 8. The words. */
{
  // slipstreamRev 4's words (2 Jan 2027, the difficulty pass) are a later deal's: these are slipstreamRev 2's and 3's.
  const goal = PUZZLE_INSTRUCTIONS.slipstream.goal;
  const live = setDealPin("arcadePreDifficulty", true);
  const help = JSON.stringify(PUZZLE_INSTRUCTIONS.slipstream);
  ok(help.includes("150") && help.includes("50") && /fastest rival/.test(help) && !/Rivals beaten|for each/.test(help) && /bell/.test(help), "the help says slipstreamRev 2's rules and no points for rivals, drafting or slingshots");
  ok(slipstreamPuzzleParts.instructions.goal === goal, "the stage's own words match the help");
  ok(/150/.test(INTRO_SCORE.slipstream ?? "") && !/slingshot|bonus/i.test(INTRO_SCORE.slipstream ?? ""), "the intro line says the race and the time");
  setDealPin("arcadePreDifficulty", live);
  const row = witness.normal[0]!;
  const { raw } = slipstreamEncodeAndReplay(row[0]!, slipstreamRideEvents(row[0]!, planOf(row), "normal", 2).events, "normal", 2);
  const d = gradeAnswer({ ...puzzles.normal, seed: row[0]! }, raw, 0);
  const text = JSON.stringify(d);
  ok(text.includes("Finish time") && text.includes("Distance points") && !text.includes("Rival points") && !text.includes("Slingshots"), "the results show the race and the finish time");
}

console.log(failures ? `FAIL slipstream-v2-check: ${failures} failed, ${passes} passed` : `slipstream-v2-check: ${passes} passed, 0 failed`);
process.exit(failures ? 1 : 0);
