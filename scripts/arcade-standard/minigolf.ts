/**
 * arcade-standard-check's entry for `minigolf` (see ./entry.ts): Minigolf golfRev 2 (crazy golf, 31 Oct 2026; golfRev 1,
 * the Sports group's first course, 30 Oct 2026, scored on the same parts; docs/arcade-standard/minigolf.md). Holes up
 * to 120 (24 a hole holed, an unfinished hole up to 20 by closeness), Par up to 40 (8 a hole), Under par up to 20 (4 a
 * hole), Speed up to 20 (all five holed). Perfect runs are both banks' witnesses through the server's replay; the core
 * line counts holes holed at the stroke limit (no par points).
 *
 * golfRev 3 (the Crazy Golf overhaul, 15 Nov 2026; rooms deal it): the same four parts on the proven hole bank at four
 * levels; its perfect runs are composed courses' witnesses (scripts/minigolf-holes-bank.ts playCourseV3) at every level
 * through the server's replay. Changed with Joe's approval, 15 Nov 2026 (routine consequence of the Crazy Golf overhaul).
 *
 * golfRev 5 (the signed Sports redesign, gallery #715, Dec 2026; rooms deal it): the same four parts, par from the
 * realistic elite's score, the landing pads and shortcuts; Under par and Speed on each level's own figures
 * (MG_V5_FIGURES). Its perfect runs are dealt courses' golfRev 5 witnesses (scripts/minigolf-holes-bank-v5.ts
 * playCourseV5) at every level through the server's replay. The entry moves to golfRev 5 as the brief asks (each new
 * stamp's entry); the roster line in arcade-standard-check is held for Joe (docs/sports-build-dec-2026/check-lines.md).
 *
 * golfRev 7 (23 Dec 2026, the club strikes the ball 0.1 s after the stroke is let go; rooms deal it): golfRev 6's parts.
 * golfRev 6 (22 Dec 2026, the agreed gameplay decisions): Holes 120 (24 a hole, an unfinished one up to 20
 * by closeness) and Par 80 (16 a hole at its target or better, less 4 a stroke over). Its perfect runs are dealt courses'
 * golfRev 6 routes at a person's pace (scripts/minigolf-holes-bank-v6.ts playCourseV6) at every level through the server's
 * replay; golfRev 5's, 4's, 2's and 1's stay proved beside them.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { readFileSync } from "node:fs";
import {
  mgClosePoints,
  minigolfFullByS,
  minigolfGameFor,
  minigolfStdParts,
  MG_CLOSE_PTS,
  MG_PAR_PTS,
  MG_UNDER_PTS,
  MINIGOLF_HOLES,
  MINIGOLF_FULL_BY_S,
  MINIGOLF_FULL_BY_S_V1,
  MINIGOLF_REV,
  MINIGOLF_REV_CLASSIC,
  MINIGOLF_STD_SPEC,
  MINIGOLF_STROKE_LIMIT,
  mgStrokeLimit,
  type MinigolfState,
} from "../../src/lib/arcade/minigolf";
import { replayMinigolfRun } from "../../src/lib/duel/minigolf";
import { MINIGOLF_BANK } from "../../src/lib/duel/minigolfBank.server";
import { MINIGOLF_BANK_V2 } from "../../src/lib/duel/minigolfBankV2.server";
import { MINIGOLF_HOLES_BANK } from "../../src/lib/duel/minigolfHolesBank.server";
import { pickMinigolfHoles } from "../../src/lib/duel/sports.server";
import { MG_LEVEL_NAMES, MINIGOLF_REV_D6, MINIGOLF_STD_SPEC_V4 } from "../../src/lib/arcade/minigolf"; // Changed with Joe's approval, 27 Nov 2026 (D6): golfRev 4
import { encodeSportsRun } from "../../src/lib/arcade/sportsKit";
import { playCourseV3, WITNESS_FILE, type WitnessFile } from "../minigolf-holes-bank";
import { MINIGOLF_REV_SIG, MINIGOLF_STD_SPEC_V5 } from "../../src/lib/arcade/minigolf";
import { pickMinigolfHolesV5 } from "../../src/lib/duel/sports.server";
import { playCourseV5, WITNESS_FILE_V5 } from "../minigolf-holes-bank-v5";
import { mgTargetPoints, MINIGOLF_REV_AGREED, MINIGOLF_REV_BUILD, MINIGOLF_REV_CLUB, MINIGOLF_STD_SPEC_V6, MINIGOLF_STD_SPEC_V7, MINIGOLF_STD_SPEC_V8 } from "../../src/lib/arcade/minigolf";
import { pickMinigolfHolesV6 } from "../../src/lib/duel/sports.server";
import { playCourseV6, WITNESS_FILE_V6 } from "../minigolf-holes-bank-v6";
import { playCourseV7 } from "../minigolf-v7-play";
import { MINIGOLF_PARS_V7 } from "../../src/lib/duel/minigolfParsV7.server";
import type { StdEntry } from "./entry";

const witness = JSON.parse(readFileSync(new URL("../fixtures/minigolf-witness.json", import.meta.url), "utf8")) as Record<string, string>;
const witnessV2 = JSON.parse(readFileSync(new URL("../fixtures/minigolf-witness-v2.json", import.meta.url), "utf8")) as Record<string, string>;
const entry0 = MINIGOLF_BANK_V2[0]!;
const game = minigolfGameFor(entry0.pars, MINIGOLF_REV);

/** A final state built from init: `holed` holes holed (first ones) in `strokes` each, the rest as given. */
function final(holed: number, strokes: number, over: Partial<MinigolfState> = {}, g = game, seed = entry0.seed): MinigolfState {
  const s = g.init(seed);
  const n = Math.min(holed, MINIGOLF_HOLES);
  return {
    ...s,
    acted: 1,
    over: 1,
    hole: MINIGOLF_HOLES - 1,
    holed: Array.from({ length: MINIGOLF_HOLES }, (_, i) => (i < n ? 1 : 0)),
    taken: Array.from({ length: MINIGOLF_HOLES }, (_, i) => (i < n ? strokes : MINIGOLF_STROKE_LIMIT)),
    close: Array.from({ length: MINIGOLF_HOLES }, () => 0),
    finishTick: 0,
    ...over,
  };
}
const part = (s: MinigolfState, key: string) => minigolfStdParts(s)!.find((p) => p.key === key)!.points;
const record = (s: MinigolfState) => Object.fromEntries(minigolfStdParts(s)!.map((p) => [p.key, p.points]));

/** golfRev 3's perfect runs: composed courses (any hole of each slot) on their witnesses, at every level. */
function perfectV3() {
  const w = JSON.parse(readFileSync(WITNESS_FILE, "utf8")) as WitnessFile;
  const out = [];
  for (const level of MG_LEVEL_NAMES)
    for (let n = 0; n < 12; n++) {
      let x = (n * 7919 + MG_LEVEL_NAMES.indexOf(level) * 104729 + 1) >>> 0;
      const draw = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0), (Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0) ^ (x >>> 7));
      const holes = pickMinigolfHoles(level, () => draw() >>> 0).map((e) => e.id);
      const pars = holes.map((id, i) => MINIGOLF_HOLES_BANK[i]!.find((e) => e.id === id)!.pars[MG_LEVEL_NAMES.indexOf(level)]!);
      const { events, state, checkpoints } = playCourseV3(holes, pars, level, w);
      const g = minigolfGameFor(pars, MINIGOLF_REV_D6, { holes, level });
      const raw = encodeSportsRun({ seed: 11, claimedScore: g.score(state), events, endTick: state.tick, checkpoints });
      const run = replayMinigolfRun(11, raw, pars, MINIGOLF_REV_D6, { holes, level });
      out.push({ label: `golfRev 4 ${level} course ${holes.join("-")}'s witness (server replay)`, score: run.flagged ? -1 : run.score, parts: record(run.state) });
    }
  return out;
}
/** golfRev 5's perfect runs: dealt courses (pickMinigolfHolesV5) on their witnesses, at every level. */
function perfectV5() {
  const w = JSON.parse(readFileSync(WITNESS_FILE_V5, "utf8")) as WitnessFile;
  const out = [];
  for (const level of MG_LEVEL_NAMES)
    for (let n = 0; n < 12; n++) {
      let x = (n * 7919 + MG_LEVEL_NAMES.indexOf(level) * 104729 + 5) >>> 0;
      const draw = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0), (Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0) ^ (x >>> 7));
      const picks = pickMinigolfHolesV5(level, () => draw() >>> 0);
      const holes = picks.map((e) => e.id);
      const pars = picks.map((e) => e.pars[MG_LEVEL_NAMES.indexOf(level)]!);
      const { events, state, checkpoints } = playCourseV5(holes, pars, level, w);
      const g = minigolfGameFor(pars, MINIGOLF_REV_SIG, { holes, level });
      const raw = encodeSportsRun({ seed: 11, claimedScore: g.score(state), events, endTick: state.tick, checkpoints });
      const run = replayMinigolfRun(11, raw, pars, MINIGOLF_REV_SIG, { holes, level });
      out.push({ label: `golfRev 5 ${level} course ${holes.join("-")}'s witness (server replay)`, score: run.flagged ? -1 : run.score, parts: record(run.state) });
    }
  return out;
}
/** golfRev 6's perfect runs: dealt courses (pickMinigolfHolesV6) on their routes at a person's pace, at every level. */
function perfectV6() {
  const w = JSON.parse(readFileSync(WITNESS_FILE_V6, "utf8")) as WitnessFile;
  const out = [];
  for (const level of MG_LEVEL_NAMES)
    for (let n = 0; n < 12; n++) {
      let x = (n * 7919 + MG_LEVEL_NAMES.indexOf(level) * 104729 + 6) >>> 0;
      const draw = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0), (Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0) ^ (x >>> 7));
      const picks = pickMinigolfHolesV6(level, () => draw() >>> 0);
      const holes = picks.map((e) => e.id);
      const pars = picks.map((e) => e.pars[MG_LEVEL_NAMES.indexOf(level)]!);
      const { events, state, checkpoints } = playCourseV6(holes, pars, level, w);
      const g = minigolfGameFor(pars, MINIGOLF_REV_AGREED, { holes, level });
      const raw = encodeSportsRun({ seed: 11, claimedScore: g.score(state), events, endTick: state.tick, checkpoints });
      const run = replayMinigolfRun(11, raw, pars, MINIGOLF_REV_AGREED, { holes, level });
      out.push({ label: `golfRev 6 ${level} course ${holes.join("-")}'s route (server replay)`, score: run.flagged ? -1 : run.score, parts: record(run.state) });
    }
  return out;
}
/** golfRev 7's and 8's perfect runs (the same routes, each on its own points): dealt courses (pickMinigolfHolesV6) on their routes at a person's pace, at every level. */
function perfectV7(rev = MINIGOLF_REV_CLUB) {
  const w = JSON.parse(readFileSync(WITNESS_FILE_V6, "utf8")) as WitnessFile;
  const out = [];
  for (const level of MG_LEVEL_NAMES)
    for (let n = 0; n < 12; n++) {
      let x = (n * 7919 + MG_LEVEL_NAMES.indexOf(level) * 104729 + 6) >>> 0;
      const draw = () => ((x = (Math.imul(x, 1103515245) + 12345) >>> 0), (Math.imul(x ^ (x >>> 15), 0x2c1b3c6d) >>> 0) ^ (x >>> 7));
      const picks = pickMinigolfHolesV6(level, () => draw() >>> 0);
      const holes = picks.map((e) => e.id);
      const pars = picks.map((e) => MINIGOLF_PARS_V7[`${e.id}:${level}`] ?? e.pars[MG_LEVEL_NAMES.indexOf(level)]!);
      const { events, state, checkpoints } = playCourseV7(holes, pars, level, w);
      const g = minigolfGameFor(pars, rev, { holes, level });
      const raw = encodeSportsRun({ seed: 11, claimedScore: g.score(state), events, endTick: state.tick, checkpoints });
      const run = replayMinigolfRun(11, raw, pars, rev, { holes, level });
      out.push({ label: `golfRev ${rev} ${level} course ${holes.join("-")}'s route (server replay)`, score: run.flagged ? -1 : run.score, parts: record(run.state) });
    }
  return out;
}
const v3Holes = MINIGOLF_HOLES_BANK.map((slot) => slot[0]!.id);
const v3Pars = MINIGOLF_HOLES_BANK.map((slot) => slot[0]!.pars[1]!);

/** golfRev 1 to 5's perfect runs, held to their own parts in `extra` (this entry's own perfect runs until golfRev 6). */
function olderPerfect() {
  return [
    ...perfectV5(),
    ...perfectV3(),
    ...MINIGOLF_BANK_V2.map((e) => {
      const run = replayMinigolfRun(e.seed, witnessV2[String(e.seed)] ?? "", e.pars, MINIGOLF_REV);
      return { label: `golfRev 2 bank course ${e.seed}'s witness (server replay)`, score: run.flagged ? -1 : run.score, parts: record(run.state) };
    }),
    ...MINIGOLF_BANK.map((e) => {
      const run = replayMinigolfRun(e.seed, witness[String(e.seed)] ?? "", e.pars, MINIGOLF_REV_CLASSIC);
      return { label: `golfRev 1 bank course ${e.seed}'s witness (server replay)`, score: run.flagged ? -1 : run.score, parts: record(run.state) };
    }),
  ];
}

export const entry: StdEntry = {
  type: "minigolf",
  field: "golfRev",
  rev: MINIGOLF_REV_BUILD,
  parts: MINIGOLF_STD_SPEC_V8.parts,
  spec: MINIGOLF_STD_SPEC_V8,
  liveSpec: true,
  perfect: () => perfectV7(MINIGOLF_REV_BUILD),
  played: () => [
    { label: "golfRev 8: one chip into the fence and then nothing", score: (() => {
      const g = minigolfGameFor(v3Pars, MINIGOLF_REV_BUILD, { holes: v3Holes });
      let s = g.init(1);
      s = g.step(s, { t: 1, k: 2, a: 4000, b: 0, c: 1 });
      while (!g.isOver(s)) s = g.step(s, null);
      return g.score(s);
    })() },
    { label: "golfRev 7: one chip into the fence and then nothing", score: (() => {
      const g = minigolfGameFor(v3Pars, MINIGOLF_REV_CLUB, { holes: v3Holes });
      let s = g.init(1);
      s = g.step(s, { t: 1, k: 2, a: 4000, b: 0, c: 1 });
      while (!g.isOver(s)) s = g.step(s, null);
      return g.score(s);
    })() },
    { label: "golfRev 6: one chip into the fence and then nothing", score: (() => {
      const g = minigolfGameFor(v3Pars, MINIGOLF_REV_AGREED, { holes: v3Holes });
      let s = g.init(1);
      s = g.step(s, { t: 1, k: 2, a: 4000, b: 0, c: 1 });
      while (!g.isOver(s)) s = g.step(s, null);
      return g.score(s);
    })() },
    { label: "golfRev 5: one chip into the fence and then nothing", score: (() => {
      const g = minigolfGameFor(v3Pars, MINIGOLF_REV_SIG, { holes: v3Holes });
      let s = g.init(1);
      s = g.step(s, { t: 1, k: 2, a: 4000, b: 0, c: 1 });
      while (!g.isOver(s)) s = g.step(s, null);
      return g.score(s);
    })() },
    { label: "golfRev 4: one chip into the fence and then nothing", score: (() => {
      const g = minigolfGameFor(v3Pars, MINIGOLF_REV_D6, { holes: v3Holes });
      let s = g.init(1);
      s = g.step(s, { t: 1, k: 2, a: 4000, b: 0, c: 1 });
      while (!g.isOver(s)) s = g.step(s, null);
      return g.score(s);
    })() },
    { label: "one putt into a rail and then nothing", score: (() => {
      const g = minigolfGameFor(entry0.pars, MINIGOLF_REV);
      let s = g.init(entry0.seed);
      s = g.step(s, { t: 1, k: 1, a: 4000, b: 0, c: 1 });
      while (!g.isOver(s)) s = g.step(s, null);
      return g.score(s);
    })() },
    { label: "a built state that played and earned nothing", score: game.score(final(0, 6)), want: 1 },
  ],
  idle: () => [{ label: "golfRev 8: an untouched run to the buzzer", score: (() => {
    const g = minigolfGameFor(v3Pars, MINIGOLF_REV_BUILD, { holes: v3Holes });
    let s = g.init(1);
    while (!g.isOver(s)) s = g.step(s, null);
    return g.score(s);
  })() }, { label: "golfRev 7: an untouched run to the buzzer", score: (() => {
    const g = minigolfGameFor(v3Pars, MINIGOLF_REV_CLUB, { holes: v3Holes });
    let s = g.init(1);
    while (!g.isOver(s)) s = g.step(s, null);
    return g.score(s);
  })() }, { label: "golfRev 6: an untouched run to the buzzer", score: (() => {
    const g = minigolfGameFor(v3Pars, MINIGOLF_REV_AGREED, { holes: v3Holes });
    let s = g.init(1);
    while (!g.isOver(s)) s = g.step(s, null);
    return g.score(s);
  })() }, { label: "golfRev 5: an untouched run to the buzzer", score: (() => {
    const g = minigolfGameFor(v3Pars, MINIGOLF_REV_SIG, { holes: v3Holes });
    let s = g.init(1);
    while (!g.isOver(s)) s = g.step(s, null);
    return g.score(s);
  })() }, { label: "golfRev 4: an untouched run to the buzzer", score: (() => {
    const g = minigolfGameFor(v3Pars, MINIGOLF_REV_D6, { holes: v3Holes });
    let s = g.init(1);
    while (!g.isOver(s)) s = g.step(s, null);
    return g.score(s);
  })() }, { label: "an untouched run to the buzzer", score: (() => {
    const g = minigolfGameFor(entry0.pars, MINIGOLF_REV);
    let s = g.init(entry0.seed);
    while (!g.isOver(s)) s = g.step(s, null);
    return g.score(s);
  })() }],
  // A core-only state: each hole holed four strokes past its target (no par points left; Easy's stroke limit).
  core: {
    fullAt: MINIGOLF_HOLES,
    at: (v: number) => final(v, 0, { pars: v3Pars, taken: v3Pars.map((p) => p + 4) }, minigolfGameFor(v3Pars, MINIGOLF_REV_BUILD, { holes: v3Holes, level: "easy" }), 1),
    parts: (s: any) => minigolfStdParts(s),
  },
  older: () => minigolfStdParts({ ...game.init(entry0.seed), rev: 0 }) === null,
  extra(ok) {
    // golfRev 6 and 7 (stored rounds): every perfect run this entry held them to still scores 200 on Holes 120 and Par 80.
    for (const r of [...perfectV7(), ...perfectV6()]) ok(r.score === 200 && (r.parts as Record<string, number>).core === 120 && (r.parts as Record<string, number>).par === 80, `minigolf: perfect run (${r.label}) scores 200 (got ${r.score})`);
    // golfRev 8 (2 Jan 2027): 24 in par or better, and a stroke over costs more the harder the level.
    for (const [level, step] of [["easy", 6], ["normal", 8], ["hard", 10], ["expert", 18]] as const) {
      const g8 = minigolfGameFor([3, 3, 3, 3, 3], MINIGOLF_REV_BUILD, { holes: v3Holes, level });
      for (let strokes = 1; strokes <= 7; strokes++) {
        const s = final(5, strokes, { pars: [3, 3, 3, 3, 3] }, g8, 1);
        const each = Math.min(24, Math.max(0, 24 - step * (strokes - 3)));
        ok(part(s, "par") === 5 * each && part(s, "core") === 80, `minigolf: golfRev 8 on ${level}, five holes in ${strokes} on par 3 → 80 + ${5 * each} (got ${part(s, "core")} + ${part(s, "par")})`);
      }
    }
    // golfRev 1 to 5: every perfect run this entry held them to still scores 200 on golfRev 5's four parts, each at its maximum.
    for (const r of olderPerfect()) {
      const parts = r.parts as Record<string, number>;
      ok(r.score === 200, `minigolf: perfect run (${r.label}) scores 200 (got ${r.score})`);
      ok(Object.keys(parts).join() === MINIGOLF_STD_SPEC_V5.parts.map((p) => p.key).join(), `minigolf: perfect run (${r.label})'s parts are golfRev 5's spec's, in order`);
      for (const p of MINIGOLF_STD_SPEC_V5.parts) ok(parts[p.key] === p.max, `minigolf: perfect run (${r.label})'s ${p.key} is its maximum ${p.max} (got ${parts[p.key]})`);
    }
    // golfRev 7: 16 at the target or better, 4 less a stroke over to nothing; no part for birdies or time.
    {
      const g7 = minigolfGameFor([3, 3, 3, 3, 3], MINIGOLF_REV_CLUB, { holes: v3Holes, level: "easy" });
      for (let strokes = 1; strokes <= 7; strokes++) {
        const s = final(5, strokes, { pars: [3, 3, 3, 3, 3] }, g7, 1);
        const each = Math.min(16, Math.max(0, 16 - 4 * (strokes - 3)));
        ok(mgTargetPoints(strokes, 3) === each && part(s, "par") === 5 * each && part(s, "core") === 120, `minigolf: golfRev 7, five holes in ${strokes} on par 3 → 120 + ${5 * each}`);
        ok(minigolfStdParts(s)!.length === 2, "minigolf: golfRev 7 has two parts");
      }
    }
    // golfRev 6: 16 at the target or better, 4 less a stroke over to nothing; no part for birdies or time.
    {
      const g6 = minigolfGameFor([3, 3, 3, 3, 3], MINIGOLF_REV_AGREED, { holes: v3Holes, level: "easy" });
      for (let strokes = 1; strokes <= 7; strokes++) {
        const s = final(5, strokes, { pars: [3, 3, 3, 3, 3] }, g6, 1);
        const each = Math.min(16, Math.max(0, 16 - 4 * (strokes - 3)));
        ok(mgTargetPoints(strokes, 3) === each && part(s, "par") === 5 * each && part(s, "core") === 120, `minigolf: golfRev 6, five holes in ${strokes} on par 3 → 120 + ${5 * each}`);
        ok(minigolfStdParts(s)!.length === 2, "minigolf: golfRev 6 has two parts");
      }
    }
    // Par: 8 at par or better, falling evenly to 0 at the stroke limit; under par 4 a hole.
    for (let strokes = 1; strokes <= MINIGOLF_STROKE_LIMIT; strokes++) {
      const s = final(5, strokes, { pars: [3, 3, 3, 3, 3] });
      const each = strokes <= 3 ? MG_PAR_PTS : Math.floor((MG_PAR_PTS * (MINIGOLF_STROKE_LIMIT - strokes)) / (MINIGOLF_STROKE_LIMIT - 3));
      ok(part(s, "par") === 5 * each, `minigolf: five holes in ${strokes} on par 3 → par ${5 * each} (got ${part(s, "par")})`);
      ok(part(s, "under") === (strokes < 3 ? 5 * MG_UNDER_PTS : 0), `minigolf: under par only below par (${strokes} strokes)`);
    }
    // golfRev 2 (31 Oct 2026): the stroke limit is par + 3, so par points fall over three strokes past par on any par.
    for (const p of [3, 4, 5]) {
      for (let strokes = p; strokes <= p + 3; strokes++) {
        const each = Math.floor((MG_PAR_PTS * (p + 3 - strokes)) / 3);
        ok(part(final(5, strokes, { pars: [p, p, p, p, p] }), "par") === 5 * each, `minigolf: golfRev 2, five holes in ${strokes} on par ${p} → par ${5 * each}`);
      }
    }
    // golfRev 1 keeps the flat six: on par 5, five strokes take the full 8 and the sixth none.
    {
      const g1p = minigolfGameFor([5, 5, 5, 5, 5], MINIGOLF_REV_CLASSIC);
      ok(part(final(5, 5, { pars: [5, 5, 5, 5, 5] }, g1p, MINIGOLF_BANK[0]!.seed), "par") === 5 * MG_PAR_PTS && part(final(5, 6, { pars: [5, 5, 5, 5, 5] }, g1p, MINIGOLF_BANK[0]!.seed), "par") === 0, "minigolf: golfRev 1's par points still reach 0 at six strokes");
    }
    // Speed only with all five holed, full by the revision's full-by time, 0 at the buzzer.
    ok(minigolfFullByS(MINIGOLF_REV) === MINIGOLF_FULL_BY_S && minigolfFullByS(MINIGOLF_REV_CLASSIC) === MINIGOLF_FULL_BY_S_V1, "minigolf: each revision's full-by time");
    ok(part(final(5, 3, { finishTick: 60 * MINIGOLF_FULL_BY_S }), "speed") === 20, `minigolf: all five holed by ${MINIGOLF_FULL_BY_S} s → speed 20`);
    ok(part(final(5, 3, { finishTick: 60 * MINIGOLF_FULL_BY_S + 360 }), "speed") < 20, `minigolf: golfRev 2 all five holed after ${MINIGOLF_FULL_BY_S} s → speed under 20`);
    const g1 = minigolfGameFor(MINIGOLF_BANK[0]!.pars, MINIGOLF_REV_CLASSIC);
    ok(part(final(5, 3, { finishTick: 60 * MINIGOLF_FULL_BY_S_V1 }, g1, MINIGOLF_BANK[0]!.seed), "speed") === 20, `minigolf: golfRev 1 all five holed by ${MINIGOLF_FULL_BY_S_V1} s → speed 20`);
    ok(part(final(5, 3, { finishTick: 7200 }), "speed") === 0, "minigolf: all five holed at the buzzer → speed 0");
    ok(part(final(4, 3, { finishTick: 60 * 40 }), "speed") === 0, "minigolf: speed needs all five holed");
    // An unfinished hole: up to 20 by closeness, never more than a hole holed.
    const c = game.init(entry0.seed).course[0]!;
    ok(mgClosePoints(c, c.cup.x, c.cup.y) === MG_CLOSE_PTS, "minigolf: closeness 20 at the cup");
    ok(mgClosePoints(c, c.tee.x, c.tee.y) === 0, "minigolf: closeness 0 at the tee's distance");
    ok(part(final(0, 6, { close: [20, 20, 20, 20, 20] }), "core") === 100, "minigolf: five unfinished holes at the cup's edge → core 100");
    // Every bank course's pars are its witness's strokes + 1 (a birdie is always possible) and under the stroke limit.
    for (const [label, bank, wit, rev] of [["golfRev 1", MINIGOLF_BANK, witness, MINIGOLF_REV_CLASSIC], ["golfRev 2", MINIGOLF_BANK_V2, witnessV2, MINIGOLF_REV]] as const) {
      let birdies = 0;
      for (const e of bank) {
        const run = replayMinigolfRun(e.seed, wit[String(e.seed)] ?? "", e.pars, rev);
        if (run.state.taken.every((t, i) => t === e.pars[i]! - 1) && e.pars.every((p) => p < MINIGOLF_STROKE_LIMIT)) birdies++;
      }
      ok(birdies === bank.length, `minigolf: every ${label} bank course's witness birdies every hole (${birdies} of ${bank.length})`);
    }
  },
};
