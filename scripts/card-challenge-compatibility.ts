/** Independent Classic challenge boundaries and server replays for the table revisions. */
import assert from "node:assert/strict";
import { challengeById, challengeTarget, challengesFor, challengeLive, evaluateChallenge } from "../src/lib/duel/practiceChallenges";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { freecellSolution, tripeaksParSolution } from "./cards/solutions";
import { inputAt, recordInput, type ArcadeInputEvent } from "../src/lib/arcade/engine";
import * as FC from "../src/lib/arcade/cards/freecell";
import * as TP from "../src/lib/arcade/cards/tripeaks";
import { encodeFreecellRun, encodeTripeaksRun } from "../src/lib/duel/cards";

function check(id: string, extra: Record<string, unknown>, met: boolean, value?: number) {
  const c = challengeById(id)!;
  const result = evaluateChallenge(c, { score: 0, extra });
  assert.equal(result.met, met, id);
  assert(result.value <= challengeTarget(c.goal));
  if (value !== undefined) assert.equal(result.value, value, id);
}
for (const tripeaksRev of [6, 7, 8]) {
  const s = { tripeaksRev, finished: true, stockPar: 8 };
  check("tripeaks.peak-bagger", { ...s, peaks: 2 }, false, 20);
  check("tripeaks.peak-bagger", { ...s, peaks: 3 }, true, 30);
  check("tripeaks.up-and-down", { ...s, bestRun: 5 }, false, 8);
  check("tripeaks.up-and-down", { ...s, bestRun: 6 }, true, 10);
  check("tripeaks.base-camp", { ...s, stockTurns: 16 }, true, 20);
  check("tripeaks.base-camp", { ...s, stockTurns: 17 }, false);
  check("tripeaks.base-camp", { ...s, stockTurns: 8, finished: false }, false, 0);
  if (tripeaksRev === 8) {
    // Hard challenges are not live yet, so this one reads its progress alone.
    check("tripeaks.summit-sprint", { ...s, finishSeconds: 31 }, false, 25);
    check("tripeaks.summit-sprint", { ...s, finishSeconds: 31 + 1 / 60 }, false, 23);
    check("tripeaks.summit-sprint", { ...s, finishSeconds: 20, finished: false }, false, 0);
  }
}
const f = { freecellRev: 7, finished: true, par: 40 };
check("freecell.all-home", { ...f, home: 39, sorted: 0, finished: false }, false);
check("freecell.all-home", { ...f, home: 40 }, true, 105);
check("freecell.by-the-book", { ...f, moves: 45 }, true, 50);
check("freecell.by-the-book", { ...f, moves: 46 }, false);
check("freecell.card-sharp", { ...f, finishSeconds: 32 }, true, 45);
check("freecell.card-sharp", { ...f, finishSeconds: 32 + 1 / 60 }, false);
check("freecell.card-sharp", { ...f, finishSeconds: 20, finished: false }, false, 0);
for (const type of ["freecell", "tripeaks"] as const) {
  const goals = challengesFor(type).filter(challengeLive);
  assert.equal(goals.length, 3);
  for (const c of goals) {
    assert(c.goal.kind === "part");
    const { label, max } = c.goal;
    const old = type === "freecell" ? { freecellRev: 6 } : { tripeaksRev: 5 };
    check(c.id, { ...old, reveal: { lines: [label + ": prior → " + max + " of " + max] } }, true, max);
    check(c.id, {}, false, 0);
  }
}
console.log("PASS Classic card boundaries, legacy progress scales and empty records");

for (const seed of [0, 1, 2, 3, 4]) {
  for (const type of ["freecell", "tripeaks"] as const) {
    const fc = type === "freecell";
    const moves = fc ? freecellSolution(seed, 7) : tripeaksParSolution(seed, 7).map(a => [a]);
    const game = fc ? FC.freecellGameAt(7, undefined) : TP.tripeaksGameAt(7, undefined);
    const events: ArcadeInputEvent[] = [];
    const checkpoints = [];
    let state = game.init(seed);
    for (let tick = 1; tick <= game.runTicks && !game.isOver(state as never); tick++) {
      if (tick % 24 === 0 && tick / 24 <= moves.length) {
        const [a = 0, b = 0, c = 0] = moves[tick / 24 - 1]!;
        recordInput(events, { t: tick, k: fc ? FC.FC_INPUT_MOVE : TP.TP_INPUT_TAP, a, b, c, d: 0 }, game.inputRanges ?? []);
      }
      state = game.step(state as never, inputAt(events, tick));
      if (tick % 300 === 0) checkpoints.push(fc ? FC.fcCheckpoint(state as FC.FcState) : TP.tpCheckpoint(state as TP.TpState));
    }
    const raw = (fc ? encodeFreecellRun : encodeTripeaksRun)({
      seed, events, checkpoints: checkpoints as never, endTick: state.tick, claimedScore: game.score(state as never),
    });
    const grade = gradeAnswer(fc ? { type: "freecell", freecellRev: 7, seed } : { type: "tripeaks", tripeaksRev: 7, seed }, raw, 0);
    assert.equal(grade.score, 200);
    for (const c of challengesFor(type).filter(challengeLive)) {
      assert(evaluateChallenge(c, grade).met, c.id + " seed " + seed);
    }
  }
}
console.log("PASS 10 live server replays, all six Classic goals met at 200");
