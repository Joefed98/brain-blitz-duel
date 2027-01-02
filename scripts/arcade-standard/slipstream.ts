/**
 * arcade-standard-check's entry for `slipstream` (Slipstream, slipstreamRev 2 since 22 Dec 2026, born on slipstreamRev 1;
 * slipstreamRev 4 since 2 Jan 2027: `entry`; docs/arcade-standard/slipstream.md): born on the standard. Registered in the second half (Dec 2026): moved up from
 * new-dec-2026/ and on STANDARD_ROSTER; slipstream-check still runs the same assertions on it too.
 *
 * slipstreamRev 2 (the agreed gameplay decisions): perfect runs are the stored proof plans (slipstream-witness-v2.ts) at
 * every level through the server replay; the core is the race, a straight line of distance to the finish; the finish time 50,
 * full for crossing before the fastest rival, none 8 s after. slipstreamRev 1's lines (rivals beaten 20 each of 5; slipstream
 * 40 full at 20 s in one; slingshots 6 each of 5; speed 30) are kept in `extra`.
 */
import {
  SLIPSTREAM_STD_SPEC, SLIPSTREAM_V3_STD_SPEC, SLIPSTREAM_V4_STD_SPEC, SLIPSTREAM_V2_TRIAL, SS_V4_SHORT_MAX, slipstreamGameFor, slipstreamTargetTick, SS_DIST, SS_DRAFT_FULL, SS_RIVALS, SS_RUN_TICKS, SS_SLING_EACH, SS_SPEED_MAX, SS_SPEED_ZERO_AFTER, slipstreamGame, slipstreamInit, slipstreamStdParts,
  type SlipstreamState,
} from "../../src/lib/arcade/slipstream";
import { SLIPSTREAM_DEAL } from "../../src/lib/duel/slipstreamDeal.server";
import { SLIPSTREAM4_DEALS } from "../../src/lib/duel/slipstreamDealV4.server";
import { slipstream4Win } from "../slipstream4-oracle";
import { slipstreamEncodeAndReplay, slipstreamOracleRun, slipstreamRideEvents } from "../slipstream-oracle";
import { divePlan } from "../slipstream-v3-plans";
import { readWitness } from "../slipstream-witness-v2";
import { replaySlipstreamRun } from "../../src/lib/duel/slipstream";
import type { StdEntry } from "./entry";

const rec = (s: SlipstreamState) => Object.fromEntries((slipstreamStdParts(s) ?? []).map((p) => [p.key, p.points]));
const maxes = (s: SlipstreamState) => Object.fromEntries((slipstreamStdParts(s) ?? []).map((p) => [p.key, p.max]));

const g2 = slipstreamGameFor("normal", 2);
/** slipstreamRev 2: `v` 149ths of the race ridden at the buzzer; 150 the finish, 8 s behind the fastest rival. */
function raceOnly(v: number): SlipstreamState {
  const s = slipstreamInit(3, "normal", 2);
  const late = slipstreamTargetTick(s) + SLIPSTREAM_V2_TRIAL.timeZeroAfter;
  return v >= 150
    ? { ...s, tick: late, ended: 1, endTick: late, pos: SS_DIST, acted: 1 }
    : { ...s, tick: SS_RUN_TICKS, ended: 2, endTick: SS_RUN_TICKS, pos: Math.ceil((v * SS_DIST) / 149), acted: 1 };
}

/** slipstreamRev 1: a race that beat `n` rivals and ran out of time (no slipstream, slingshot or speed). */
let base: SlipstreamState | null = null;
function coreOnly(n: number): SlipstreamState {
  const s = (base ??= slipstreamInit(3));
  return { ...s, tick: SS_RUN_TICKS, ended: 2, endTick: SS_RUN_TICKS, beaten: (1 << Math.min(n, SS_RIVALS)) - 1, acted: 1 };
}

/** The deal seeds the perfect runs replay (Normal's first two; slipstream-check proves every list). */
export const SLIPSTREAM_ENTRY_SEEDS = [0, 1] as const;

/** slipstreamRev 3, dealt before the difficulty pass (2 Jan 2027). */
export const earlier: StdEntry = {
  type: "slipstream",
  field: "slipstreamRev",
  rev: 3,
  parts: SLIPSTREAM_V3_STD_SPEC.parts,
  spec: SLIPSTREAM_V3_STD_SPEC,
  before: 2,
  perfect: () =>
    (["easy", "normal", "hard", "expert"] as const).flatMap((level) =>
      readWitness()[level].slice(0, 3).map((row) => {
        const r = slipstreamEncodeAndReplay(row[0]!, slipstreamRideEvents(row[0]!, divePlan(level, row[0]!), level, 3).events, level, 3).result;
        return { label: `${level} deal seed ${row[0]}'s proof run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [
    { label: "slipstreamRev 2: a press, then hardly moved at the buzzer", score: g2.score({ ...slipstreamInit(4, "normal", 2), tick: SS_RUN_TICKS, ended: 2, endTick: SS_RUN_TICKS, acted: 1 }), want: 1 },
    { label: "slipstreamRev 2: half the race at the buzzer", score: g2.score(raceOnly(75)) },
    { label: "a press, then last and out of time", score: slipstreamGame.score({ ...slipstreamInit(4), tick: SS_RUN_TICKS, ended: 2, endTick: SS_RUN_TICKS, acted: 1 }), want: 1 },
    { label: "a press and 2 rivals beaten", score: slipstreamGame.score({ ...slipstreamInit(4), tick: SS_RUN_TICKS, ended: 2, endTick: SS_RUN_TICKS, beaten: 3, acted: 1 }) },
  ],
  idle: () => [
    { label: "slipstreamRev 2: no input, cruising over the line", score: g2.score({ ...raceOnly(150), acted: 0 }) },
    { label: "an untouched init(12)", score: slipstreamGame.score(slipstreamInit(12)) },
    { label: "no input, cruising to the buzzer", score: slipstreamGame.score({ ...slipstreamInit(12), tick: SS_RUN_TICKS, ended: 2, endTick: SS_RUN_TICKS, draftTicks: 900 }) },
  ],
  help: { terms: ["finishing", "fastest rival"] },
  core: { fullAt: 150, at: raceOnly, parts: slipstreamStdParts },
  older: () => slipstreamStdParts({ ...slipstreamInit(5), rev: 0, acted: 1 }) === null,
  extra(ok) {
    // slipstreamRev 2.
    const two = raceOnly(150);
    const at2 = (t: number, over: Partial<SlipstreamState> = {}) => rec({ ...two, endTick: t, ...over });
    const target = slipstreamTargetTick(two);
    ok(two.rivals.first === target + 1 && at2(target).time === 50 && at2(target - 200).time === 50 && at2(target + 12).time! < 50, "slipstreamRev 2: the time part is full for crossing before the fastest rival, and only then");
    ok(at2(target + 240).time === 25 && at2(target + 480).time === 0 && at2(target + 480).core === 150, "slipstreamRev 2: the time falls in a straight line to none 8 s after, the race 150 at any finish");
    ok(rec({ ...raceOnly(149), pos: SS_DIST - 1 }).core === 148 && rec(raceOnly(149)).time === 0, "slipstreamRev 2: short of the line stays under 150 and earns no time");
    ok(JSON.stringify(at2(target + 60)) === JSON.stringify(at2(target + 60, { beaten: 31, draftTicks: 2000, slings: 5, swoops: 4, covers: 3 })), "slipstreamRev 2: rivals beaten, drafting and technique score nothing");
    // slipstreamRev 1's own perfect runs and lines, unchanged.
    for (const i of SLIPSTREAM_ENTRY_SEEDS) {
      const r = slipstreamOracleRun(SLIPSTREAM_DEAL[i]!, "normal").result;
      ok(r.score === 200 && !r.flagged, `slipstreamRev 1: Normal deal seed ${SLIPSTREAM_DEAL[i]}'s oracle run is still 200 (${r.score})`);
    }
    ok([0, 1, 2, 3, 4, 5].every((n) => rec(coreOnly(n)).core === 20 * n), "slipstreamRev 1: 20 for each rival beaten, a straight line");
    ok(SLIPSTREAM_STD_SPEC.parts.reduce((a, p) => a + p.max, 0) === 200, "slipstreamRev 1: its parts sum to 200");
    const s = { ...slipstreamInit(5), tick: 300, ended: 2, endTick: 300, acted: 1 };
    const part = (st: SlipstreamState, key: string) => slipstreamStdParts(st)!.find((p) => p.key === key)!.points;
    ok(part({ ...s, slings: 1 }, "sling") === SS_SLING_EACH && part({ ...s, slings: SS_RIVALS }, "sling") === 30, "slipstream: 6 for each slingshot, 30 for all 5");
    ok(part({ ...s, draftTicks: SS_DRAFT_FULL / 2 }, "draft") === 20 && part({ ...s, draftTicks: SS_DRAFT_FULL * 3 }, "draft") === 40, "slipstream: the slipstream part is a straight line, full at 20 s");
    ok(part(s, "speed") === 0, "slipstream: no speed points without a finish");
    const par = s.rivals.par;
    const fin = { ...s, ended: 1, endTick: par };
    ok(part(fin, "speed") === SS_SPEED_MAX && part({ ...fin, endTick: par - 60 }, "speed") === SS_SPEED_MAX, "slipstream: speed is full at the fastest rival's time or better");
    ok(part({ ...fin, endTick: par + SS_SPEED_ZERO_AFTER }, "speed") === 0, "slipstream: speed is 0 eight seconds after it");
    ok(part({ ...fin, endTick: par + SS_SPEED_ZERO_AFTER / 2 }, "speed") === 15, "slipstream: speed falls on a straight line (halfway 15)");
  },
};

/* slipstreamRev 4 (2 Jan 2027, the difficulty pass): five laps on a 90 s clock; the distance 120, over the line 30, the finish time 50. */
const g4 = slipstreamGameFor("normal", 4);
/** `v` 120ths of the race ridden at the buzzer; 120 the finish, on the last tick of the clock, which earns no time. */
function laps(v: number): SlipstreamState {
  const s = slipstreamInit(3, "normal", 4);
  const late = s.rivals.run;
  return v >= SS_V4_SHORT_MAX
    ? { ...s, tick: late, ended: 1, endTick: late, pos: s.rivals.dist, acted: 1 }
    : { ...s, tick: s.rivals.run, ended: 2, endTick: s.rivals.run, pos: Math.ceil((v * s.rivals.dist) / SS_V4_SHORT_MAX), acted: 1 };
}

export const entry: StdEntry = {
  type: "slipstream",
  field: "slipstreamRev",
  rev: 4,
  parts: SLIPSTREAM_V4_STD_SPEC.parts,
  spec: SLIPSTREAM_V4_STD_SPEC,
  liveSpec: true,
  before: 3,
  perfect: () =>
    (["easy", "normal", "hard", "expert"] as const).flatMap((level) =>
      SLIPSTREAM4_DEALS[level].slice(0, 3).map((seed) => {
        const r = replaySlipstreamRun(seed, slipstream4Win(seed, level)!.raw, level, 4);
        return { label: `${level} deal seed ${seed}'s proof run through the server replay`, score: r.score, parts: rec(r.state), partMaxes: maxes(r.state) };
      }),
    ),
  played: () => [
    { label: "a press, then hardly moved at the buzzer", score: g4.score({ ...laps(0), pos: 0 }), want: 1 },
    { label: "half the race at the buzzer", score: g4.score(laps(60)), want: 60 },
  ],
  idle: () => [
    { label: "an untouched init(12)", score: g4.score(slipstreamInit(12, "normal", 4)) },
    { label: "no input, cruising over the line", score: g4.score({ ...laps(120), acted: 0 }) },
  ],
  help: { terms: ["for finishing", "fastest rival"] },
  core: { fullAt: SS_V4_SHORT_MAX, at: laps, parts: slipstreamStdParts, finishParts: ["home"] },
  older: () => slipstreamStdParts({ ...slipstreamInit(5), rev: 0, acted: 1 }) === null,
  extra(ok) {
    const home = laps(120);
    const target = slipstreamTargetTick(home);
    const at = (t: number, over: Partial<SlipstreamState> = {}) => rec({ ...home, endTick: t, ...over });
    ok(at(target).time === 50 && at(target - 200).time === 50 && at(target + 12).time! < 50, "slipstream: the time part is full for crossing before the fastest rival, and only then");
    const half = (target + home.rivals.run) >> 1;
    ok(Math.abs(at(half).time! - 25) <= 1 && at(home.rivals.run - 1).time === 0 && g4.score(home) === 150, "slipstream: the time falls in a straight line to none at 90 s; any finish is 150 or more");
    ok(g4.score({ ...laps(119), pos: home.rivals.dist - 1 }) === 119, "slipstream: a metre short of the line is under 120");
    ok(JSON.stringify(at(target + 60)) === JSON.stringify(at(target + 60, { beaten: 31, draftTicks: 2000, slings: 5, swoops: 4, covers: 3 })), "slipstream: rivals beaten, drafting and technique score nothing of their own");
  },
};
