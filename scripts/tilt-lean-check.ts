/**
 * tilt-lean-check: Tilt's tiltRev 14 (the Strategy redesign build, 18 Dec 2026; the signed Strategy gallery #714, round 4:
 * "steering by leaning the disc on two axes"; docs/arcade-standard/tilt.md "tiltRev 14").
 *
 *  1. Legacy: every tiltRev 13 run recorded on main before this stamp (scripts/fixtures/tilt-lean-legacy.json.gz,
 *     scripts/tilt-lean-legacy-record.ts; random drags and the skill bots on Normal's and every level's deal seeds)
 *     replays exactly: score, flag, final-state digest and checkpoints.
 *  2. The rule: on tiltRev 14 the disc never turns (a drag changes nothing); the pad's lean pulls each marble
 *     GRAVITY × lean / TILT_LEAN_R on each axis, held inside the pad's circle; the lean is in the checkpoint checksum; the
 *     older stamps' input ranges are unchanged (no lean kind on them).
 *  3. The mazes: tiltRev 13's at every level (cells, walls, holes, keys, ice, cups, amber marbles), every marble 45 % of
 *     a cell, each par TILT_L_PAR_PCT % of tiltRev 13's scale.
 *  4. 200 on every deal: every seed of TILT_DEAL_LEAN (Normal and each level) has a witness that replays through the
 *     server's grade on the tiltRev 14 puzzle as rooms deal it to exactly 200, unflagged (scripts/tilt-lean-deal.ts).
 *  5. The plumbing: rooms deal tiltRev 14 at every level from TILT_DEAL_LEAN; the pin tiltPreLean deals tiltRev 13 as
 *     before; LIVE_BANDS and the practice stamps carry tiltRev 14.
 */
import { TILT_REV_TIMED } from "../src/lib/arcade/tiltPlates";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { inputAt, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import {
  tiltCheckpoint, tiltGameFor, tiltGameForLevel, tiltLeanEvent, tiltLeanOf, tiltMazesL13, tiltMazesLean, tiltMazesT, tiltParT,
  TILT_INPUT_DRAG, TILT_INPUT_LEAN, TILT_INPUT_RANGES, TILT_LEAN_INPUT_RANGES, TILT_LEAN_R, TILT_LEVELS_V13, TILT_LEVEL_NAMES, TILT_L_BALL, TILT_L_PAR_PCT,
  TILT_REV_LEAN, TILT_REV_THREE, TILT_T_PAR_SCALE, type TiltLevel, type TiltState,
} from "../src/lib/arcade/tilt";
import { replayTiltRun } from "../src/lib/duel/tilt";
import { TILT_DEAL_LEAN } from "../src/lib/duel/tiltDealLean.server";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import { LIVE_BANDS } from "../src/lib/arcade/liveBands";
import { PRACTICE_STAMPS } from "../src/lib/duel/practiceStamps.data";
import type { Level } from "../src/lib/levels/levels";
import { dealAt } from "./level-tune";
import { jsonDigest, type Row } from "./tilt-rev11-record";
import { tiltStateDigest } from "./tilt-expand-record";
import { TILT_LEAN_LEGACY } from "./tilt-lean-legacy-record";
import { TILT_LEAN_DEALS, TILT_LEAN_WITNESS, tiltLeanCandidates, type TiltLeanWitness } from "./tilt-lean-deal";

let failed = 0;
function ok(cond: boolean, msg: string): void {
  console.log(`${cond ? "PASS" : "FAIL"} ${msg}`);
  if (!cond) failed++;
}
const json = JSON.stringify;

// ------------------------------------------------------------------------------------------------ 1. legacy
{
  const fx = JSON.parse(gunzipSync(readFileSync(TILT_LEAN_LEGACY)).toString()) as { recordedOn: string; runs: (Row & { deal: string })[] };
  let same = 0;
  const bad: string[] = [];
  for (const r of fx.runs) {
    const g = replayTiltRun(r.seed, r.raw, r.rev);
    const hit = g.score === r.score && Boolean(g.flagged) === r.flagged && tiltStateDigest(g.state) === r.digest && jsonDigest(g.checkpoints) === r.checkpoints;
    if (hit) same++;
    else bad.push(`${r.deal} ${r.seed} ${r.kind}: ${g.score} vs ${r.score}`);
  }
  ok(fx.runs.length >= 48 && same === fx.runs.length, `legacy: ${same} of ${fx.runs.length} tiltRev 13 runs recorded on ${fx.recordedOn} replay exactly (score, flag, final state, checkpoints)${bad.length ? `; ${bad.slice(0, 4).join("; ")}` : ""}`);
}

// ------------------------------------------------------------------------------------------------ 2. the rule
{
  const game = tiltGameFor(TILT_REV_LEAN);
  const seed = TILT_DEAL_LEAN.normal[0]!;
  const run = (events: ArcadeInputEvent[], ticks: number): TiltState => {
    let s = game.init(seed);
    for (let t = 1; t <= ticks; t++) s = game.step(s, events.find((e) => e.t === t) ?? null);
    return s;
  };
  const still = run([], 120);
  const dragged = run(Array.from({ length: 100 }, (_, k) => ({ t: k + 2, k: TILT_INPUT_DRAG, a: 40 + k * 3, b: 0, c: 1, d: 0 })), 120);
  ok(dragged.angle === 0 && json(tiltCheckpoint(dragged)) === json(tiltCheckpoint(still)), "rule: a drag never turns the disc on tiltRev 14 (the run is the same as with no input)");
  const leanR = run([tiltLeanEvent(TILT_LEAN_R, 0, 1)], 30);
  const leanL = run([tiltLeanEvent(-TILT_LEAN_R, 0, 1)], 30);
  const s0 = game.init(seed);
  ok(leanR.lean === 1 && leanR.lx === TILT_LEAN_R && leanR.x >= s0.x && leanL.x <= s0.x && (leanR.x !== s0.x || leanL.x !== s0.x), `rule: a full lean right pulls the marble right and left pulls it left (x ${s0.x} → ${leanR.x} / ${leanL.x})`);
  const corner = tiltLeanOf(64, 64);
  ok(corner.lx * corner.lx + corner.ly * corner.ly <= TILT_LEAN_R * TILT_LEAN_R && corner.lx === corner.ly && corner.lx >= 44, `rule: the lean is held inside the pad's circle (64, 64 → ${corner.lx}, ${corner.ly}); ${json(tiltLeanOf(10, -20))} inside it is kept`);
  ok(json(tiltLeanOf(10, -20)) === json({ lx: 10, ly: -20 }) && json(tiltLeanOf(500, 0)) === json({ lx: 64, ly: 0 }), "rule: a lean inside the circle is exact; out of range is clamped first");
  const a = run([tiltLeanEvent(30, 20, 1)], 1);
  const b = run([tiltLeanEvent(30, 21, 1)], 1);
  ok(tiltCheckpoint(a).checksum !== tiltCheckpoint(b).checksum, "rule: the lean is in the checkpoint checksum");
  ok(json(TILT_INPUT_RANGES) === json([{ k: TILT_INPUT_DRAG, a: [0, 440], b: [0, 0], c: [0, 255], d: [0, 0] }]) && tiltGameFor(TILT_REV_THREE).inputRanges === TILT_INPUT_RANGES && game.inputRanges === TILT_LEAN_INPUT_RANGES && TILT_LEAN_INPUT_RANGES.length === 1 && TILT_LEAN_INPUT_RANGES[0]!.k === TILT_INPUT_LEAN, "rule: tiltRev 13 and older keep the drag's input range only; tiltRev 14's game takes the pad's only");
  // A lean event recorded the phone's way is the event the sim reads.
  const e = tiltLeanEvent(-12, 40, 7);
  ok(inputAt([e], 7) === e && e.a === TILT_LEAN_R - 12 && e.b === TILT_LEAN_R + 40, "rule: the pad's event carries the lean offset by TILT_LEAN_R on each axis");
}

// ------------------------------------------------------------------------------------------------ 3. the mazes
{
  let bad = 0;
  let n = 0;
  for (const deal of TILT_LEAN_DEALS) {
    const level = deal === "normal" ? undefined : (deal as TiltLevel);
    for (const seed of TILT_DEAL_LEAN[deal].slice(0, 12)) {
      const lean = tiltMazesLean(seed, level);
      const old = level ? tiltMazesL13(seed, level) : tiltMazesT(seed);
      const scale = level ? TILT_LEVELS_V13[level].parScale : TILT_T_PAR_SCALE;
      lean.forEach((m, i) => {
        const o = old[i]!;
        n++;
        const same = json({ ...m, br: 0, par: 0 }) === json({ ...o, br: 0, par: 0 });
        if (!same || m.br !== Math.trunc((m.cs * TILT_L_BALL) / 100) || m.par !== tiltParT(o, Math.trunc((scale * TILT_L_PAR_PCT[deal]) / 100))) bad++;
      });
      if (lean.length !== old.length) bad++;
    }
  }
  ok(bad === 0 && n > 0, `mazes: ${n} tiltRev 14 mazes are tiltRev 13's exactly but for the marble (45 % of a cell) and the par (${json(TILT_L_PAR_PCT)} % of 13's scale)`);
}

// ------------------------------------------------------------------------------------------------ 4. 200 on every deal
{
  const stored = JSON.parse(gunzipSync(readFileSync(TILT_LEAN_WITNESS)).toString()) as { witnesses: TiltLeanWitness[] };
  for (const deal of TILT_LEAN_DEALS) {
    const level = deal === "normal" ? undefined : (deal as TiltLevel);
    const list = TILT_LEAN_DEAL_OF(deal);
    const wit = new Map(stored.witnesses.filter((w) => w.deal === deal).map((w) => [w.seed, w.raw]));
    let at200 = 0;
    const bad: string[] = [];
    for (const seed of list) {
      const raw = wit.get(seed);
      const puzzle = { type: "tilt", seed, tiltRev: TILT_REV_LEAN, ...(level ? { level } : {}) } as const;
      const g = raw ? gradeAnswer(puzzle as never, raw, 0) : null;
      if (g && g.score === 200 && g.isCorrect) at200++;
      else bad.push(`${seed}: ${g ? g.score : "no witness"}`);
    }
    const kept = list.length / Math.max(1, tiltLeanCandidates(deal).length);
    ok(list.length > 0 && at200 === list.length && kept >= 0.9, `200: every ${deal} deal seed (${list.length}, ${(kept * 100).toFixed(0)} % of tiltRev 13's) has a witness the server grades exactly 200${bad.length ? `; ${bad.slice(0, 3).join("; ")}` : ""}`);
  }
}
function TILT_LEAN_DEAL_OF(deal: (typeof TILT_LEAN_DEALS)[number]): readonly number[] {
  return TILT_DEAL_LEAN[deal];
}

// ------------------------------------------------------------------------------------------------ 5. the plumbing
{
  const levels: Level[] = ["normal", "easy", "hard", "expert"];
  setDealPin("tiltPrePlates", true); // Changed 22 Dec 2026 (routine consequence of tiltRev 15): the pin deals tiltRev 14 as rooms did
  for (const level of levels) {
    const ps = Array.from({ length: 6 }, (_, n) => dealAt("tilt", level, n) as { tiltRev?: number; seed: number; level?: string });
    const list = TILT_DEAL_LEAN[level as "normal"];
    ok(ps.every((p) => p.tiltRev === TILT_REV_LEAN && list.includes(p.seed) && (level === "normal" ? p.level === undefined : p.level === level)), `deal: rooms deal ${level} on tiltRev 14 from TILT_DEAL_LEAN.${level}`);
    // The game the puzzle plays is the leaned one at its level.
    const g = tiltGameForLevel(TILT_REV_LEAN, level === "normal" ? undefined : level);
    ok(!!g.init(ps[0]!.seed).lean && (level === "normal" || g.init(ps[0]!.seed).lvl === level), `deal: a ${level} tiltRev 14 puzzle plays the leaned game at its level`);
  }
  setDealPin("tiltPrePlates", false);
  setDealPin("tiltPreLean", true);
  const pinned = levels.map((l) => dealAt("tilt", l, 3) as { tiltRev?: number });
  setDealPin("tiltPreLean", false);
  ok(pinned.every((p) => p.tiltRev === TILT_REV_THREE), "deal: the pin tiltPreLean deals tiltRev 13 at every level as before");
  // Changed 22 Dec 2026 (routine consequence of tiltRev 15).
  ok(LIVE_BANDS.tilt?.rev === TILT_REV_TIMED, "plumbing: LIVE_BANDS carries tiltRev 16");
  // Changed 22 Dec 2026 (routine consequence of tiltRev 15).
  ok(/tiltRev=16\b/.test(json(PRACTICE_STAMPS)), "plumbing: the practice stamps carry tiltRev 16");
  void TILT_LEVEL_NAMES;
}

console.log(failed ? `tilt-lean-check: ${failed} FAIL` : "tilt-lean-check: all PASS");
process.exit(failed ? 1 : 0);
