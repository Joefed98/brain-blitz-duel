/** Current Logic deals, independent of the historical recordings and era pins. Run with Bun. */
import assert from "node:assert/strict";
import { dealtSignature, stampSignature } from "../src/lib/duel/dealSignature";
import { minesSubmissionHold } from "../src/lib/arcade/minesweeperView";
import { gradeAnswer, generatePuzzle } from "../src/lib/duel/generate.server";
import { withSeededRandom } from "../src/lib/duel/random";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { gradeRoomAnswer } from "../src/lib/duel/roomGrade.server";
import { encodeSudoku } from "../src/lib/duel/logic";
import { encodeFloodMoves } from "../src/lib/duel/flood";
import { isKillerSudoku } from "../src/lib/duel/killerSudoku";
import { isFloodWide } from "../src/lib/duel/floodWide";
import { towerScatter } from "../src/lib/duel/towerScatter";
import { pickIntroDemo, type IntroDemoRow } from "../src/lib/duel/introDemo.functions";
import { readFileSync } from "node:fs";
import { bundledIntroDemo } from "../src/lib/duel/bundledDemos";
import { pickLogicDemo } from "../src/lib/duel/bundledDemos/logic1";
import { exampleFor } from "./shots/examples";
import { sentAnswer } from "./standard-lib";
import { decodeTowerMoves } from "../src/lib/duel/tower";
import { decodeTubeMoves, decodeTubeLog } from "../src/lib/duel/tubes";

import { spec as safeSlips } from "./logic-dec22/safe";
import { encodeNonoCells } from "../src/lib/duel/nonogram";
import { trEncode, trSlots } from "../src/lib/duel/trail";
import { encodeFillomino } from "../src/lib/duel/fillomino";
import { encodeTents } from "../src/lib/duel/tents";
import { encodeShikaku } from "../src/lib/duel/shikaku";
import { encodeLamps } from "../src/lib/duel/lightUp";
import { encodeFences, fencesEdgeCount } from "../src/lib/duel/fences";
import { encodeBridges } from "../src/lib/duel/bridges";
import { minesCheckpoint, minesweeperGameFor, MINES_CHECKPOINT_INTERVAL, minesCleared, MINES_HIDDEN, MINES_INPUT_TAP, MINES_MODE_REVEAL } from "../src/lib/arcade/minesweeper";
import { encodeMinesweeperRun } from "../src/lib/duel/minesweeper";
import { setDealPin } from "../src/lib/duel/dealEra";

setDealPin("floodPreAgreed", true); // Colour Flood floodRev 4 (22 Dec 2026) is flood-agreed-check's

const longLog = Array(401).fill("0>1").join(",");
assert.equal(decodeTowerMoves(longLog).length, 400);
assert.equal(decodeTubeMoves(longLog).length, 200);
assert.equal(decodeTubeLog("u,r," + longLog).length, 300);
for (const pin of ["minesPreLogic", "preLogicOverhaul1"] as const) {
  const historical = withSeededRandom(41, () => generatePuzzle("minesweeper", {}, { pins: [pin] }));
  assert.ok(!("minesHoldRev" in historical));
}

const beforeDec22 = JSON.parse(readFileSync("scripts/fixtures/logic-demos-before-dec22.json", "utf8")) as Record<"sudoku" | "tower" | "flood", IntroDemoRow>;
for (const type of ["sudoku", "tower", "flood"] as const) {
  // 22 Dec 2026: the bundled demos are on today's boards now; the older ones are read from their frozen copy.
  const old = beforeDec22[type];
  assert.ok(old);
  assert.equal(pickIntroDemo(type, null, old), null);
  assert.equal(pickIntroDemo(type, old, old), null);
  // The app falls back to the bundled demo, which is today's: the older one is never what plays.
  assert.notEqual(pickLogicDemo(type, old), old);
  assert.equal(pickLogicDemo(type, old), bundledIntroDemo(type));
  // Synthetic metadata for the selector only. No legacy touches are played on the new board.
  const puzzle = splitPuzzle(exampleFor(type)).pub;
  assert.ok(({ sudoku: isKillerSudoku, tower: towerScatter, flood: isFloodWide })[type](puzzle), type);
  const current = { ...old, puzzle };
  const stale = { ...current, input_log: { ...current.input_log, presentation: "obsolete" } };
  assert.equal(pickIntroDemo(type, stale, old), null);
  assert.equal(pickIntroDemo(type, old, stale), null);
  assert.equal(pickIntroDemo(type, current, old), current);
  assert.equal(pickIntroDemo(type, stale, current), current);
  assert.equal(pickLogicDemo(type, current), current);
}

for (const level of ["easy", "normal", "hard", "expert"] as const) {
  for (const type of ["sudoku", "flood", "tower", "minesweeper"] as const) {
    const p = withSeededRandom(41, () => generatePuzzle(type, { level, bankSeed: 41 }));
    assert.equal(p.type, type);
    // The stamp is today's deal for every game (the pin above lifted for this one deal: any pin holds back Killer Sudoku's too).
    setDealPin("floodPreAgreed", false);
    const today = withSeededRandom(41, () => generatePuzzle(type, { level, bankSeed: 41 }));
    setDealPin("floodPreAgreed", true);
    if (level === "normal") assert.equal(stampSignature(today), dealtSignature(type));
    if (p.type === "minesweeper") {
      assert.equal(p.minesHoldRev, 1);
      for (const kind of ["win", "loss", null] as const) {
        assert.equal(minesSubmissionHold(kind, p.minesHoldRev, true), minesSubmissionHold(kind, p.minesHoldRev, false));
      }
      assert.equal(minesSubmissionHold("win", undefined, true), 600);
      assert.equal(minesSubmissionHold("win", undefined, false), 1800);
      assert.equal(minesSubmissionHold("loss", undefined, false), 1500);
      // Known-safe taps through the actual simulator, wire format and server replay.
      const game = minesweeperGameFor(p.minesRev);
      let state = game.init(p.seed);
      const checkpoints = [];
      const events = [];
      while (!game.isOver(state)) {
        const a = state.open.findIndex((v, i) => v === MINES_HIDDEN && !state.mines[i]);
        const tap = a >= 0 && state.tick % 12 === 0
          ? { k: MINES_INPUT_TAP, a, b: MINES_MODE_REVEAL, c: 0, d: 0, t: state.tick + 1 }
          : null;
        if (tap) events.push(tap);
        state = game.step(state, tap);
        if (state.tick % MINES_CHECKPOINT_INTERVAL === 0) checkpoints.push(minesCheckpoint(state));
      }
      assert.ok(minesCleared(state));
      const run = encodeMinesweeperRun({ seed: p.seed, claimedScore: game.score(state), events, endTick: state.tick, checkpoints });
      assert.equal(gradeAnswer(p, run, 0).score, 200);
      continue;
    }
    const drafts: string[] = [];
    if (p.type === "sudoku") {
      assert.ok(isKillerSudoku(p));
      const grid = [...p.givens];
      for (const [i, v] of p.solution!.entries()) {
        if (grid[i]) continue;
        grid[i] = v;
        drafts.push(encodeSudoku(grid));
      }
    } else if (p.type === "flood") {
      assert.equal(isFloodWide(p), level !== "easy");
      p.solution!.forEach((_, i) => drafts.push(encodeFloodMoves(p.solution!.slice(0, i + 1))));
    } else if (p.type === "tower") {
      assert.ok(towerScatter(p));
      const moves = p.solution!.split(",");
      moves.forEach((_, i) => drafts.push(moves.slice(0, i + 1).join(",")));
    } else throw new Error(type);
    const send = sentAnswer(p, drafts.map((answer, i) => ({ answer, atMs: (i + 1) * 150 })));
    const nowMs = drafts.length * 150;
    const receipt = { phase: "puzzle" as const, phaseStartedAt: new Date(0).toISOString(), nowMs };
    const { graded } = gradeRoomAnswer(p, receipt, send, puzzleTimeLimitMs(p) - nowMs);
    assert.equal(graded.answer, drafts.at(-1), type);
    assert.ok(graded.isCorrect);
    assert.equal(graded.score, 200, level + " " + type);
    const late = gradeRoomAnswer(p, { ...receipt, phase: "reveal" }, send, puzzleTimeLimitMs(p));
    assert.equal(late.msLeft, 0);
    assert.ok(late.graded.score < graded.score);
    console.log(level, type, drafts.length, graded.score);
  }
}
setDealPin("floodPreAgreed", false); // no Colour Flood below: these games on today's deals, nothing pinned
// A score ceiling probe for the other puzzle stages. These are ideal answers, not human timing estimates.
for (const type of ["tubes", "safe", "nonogram", "tents", "shikaku", "lightup", "trail", "fences", "fillomino", "bridges"] as const) {
  for (const level of ["easy", "normal", "hard", "expert"] as const) {
    const p = withSeededRandom(41, () => generatePuzzle(type, { level, bankSeed: 41 }));
    assert.equal(p.type, type);
    const answer = (() => {
      switch (p.type) {
        case "tubes": return p.solution!;
        case "safe": return safeSlips.perfect(p).at(-1)!.answer;
        case "nonogram": return encodeNonoCells(p.pattern!.map(v => v ? 1 : 0));
        case "tents": return encodeTents(p.solution!);
        case "shikaku": return encodeShikaku(p.solution!);
        case "lightup": return encodeLamps(p.solution!, []);
        case "trail": return trEncode(trSlots(p.givens, p.solution!));
        case "fences": return encodeFences(Array.from({ length: fencesEdgeCount(p.size) }, (_, i) => p.solution!.includes(i) ? 1 : 0));
        case "fillomino": return encodeFillomino(p.solution!);
        case "bridges": return encodeBridges(p.solution!);
        default: throw new Error(type);
      }
    })();
    const send = sentAnswer(p, [{ answer, atMs: 3000 }]);
    const receipt = { phase: "puzzle" as const, phaseStartedAt: new Date(0).toISOString(), nowMs: 3000 };
    const { graded } = gradeRoomAnswer(p, receipt, send, puzzleTimeLimitMs(p) - 3000);
    assert.equal(graded.answer, answer, type);
    assert.ok(graded.isCorrect, type);
    assert.equal(graded.score, 200, level + " " + type);
  }
}
console.log("PASS logic-current-check");
