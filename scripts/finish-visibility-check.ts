/** Check the time actually left clear by the live catalogue, including the runs filed under puzzles. */
import assert from "node:assert/strict";
import { LAST_MOVE_MS } from "../src/components/roundEnd/lastMove";
import { ACTIVE_PUZZLE_TYPES } from "../src/lib/duel/catalogue";
import { loadGameDef } from "../src/lib/duel/gameLoader";
import type { PuzzleData } from "../src/lib/duel/types";
import { armRoundEnd, holdRoundEnd, roundEndFacts } from "../src/lib/roundEnd/run";
import { cancelSting } from "../src/lib/roundEnd/finishSounds";
import {
  nextRoundEndAt,
  ROUND_END_START,
  stepRoundEnd,
  type RoundEndFactsNow,
} from "../src/lib/roundEnd/sequence";
import {
  ROUND_END_MARQUEE_MS,
  ROUND_END_STILL_MS,
  ROOM_BOX_MS,
  ROOM_REVEAL_MIN_MS,
} from "../src/lib/roundEnd/timing";
import { finishLength, type RoundOutcome } from "../src/lib/roundEnd/types";

// An ungraded board can settle without inventing a win or loss. A verdict arriving
// during the move takes precedence, and a closing room always keeps its reveal.
const pending: RoundEndFactsNow = {
  definition: { kind: "puzzle", finishMs: { win: 3000, loss: 3000 }, Box: () => null },
  puzzle: { type: "sudoku" } as PuzzleData,
  run: null,
  still: false,
  now: 0,
  ended: { by: "submit", answer: "" },
  correct: null,
  score: null,
  landed: false,
  offline: false,
  closesAt: undefined,
  needsResult: true,
  tapped: false,
  boardUntil: LAST_MOVE_MS,
};
const waiting = stepRoundEnd(ROUND_END_START, pending);
assert.equal(waiting.phase, "wait");
assert.equal(nextRoundEndAt(waiting, pending), 2000);
assert.equal(stepRoundEnd(waiting, { ...pending, now: 1999, offline: true }).phase, "wait");
assert.equal(stepRoundEnd(waiting, { ...pending, now: 2000, offline: true }).phase, "done");
assert.equal(stepRoundEnd(waiting, { ...pending, now: 50, closesAt: 2500 }).phase, "done");
for (const correct of [true, false]) {
  const graded = stepRoundEnd(waiting, { ...pending, now: 200, correct, landed: true });
  assert.equal(graded.phase, "finish");
  assert.equal(graded.from, 200);
  assert.equal(graded.outcome?.result, correct ? "win" : "loss");
}

let runs = 0;
let puzzles = 0;
for (const type of ACTIVE_PUZZLE_TYPES) {
  const def = (await loadGameDef(type))?.roundEnd;
  assert(def, type);
  const causes = typeof def.finishMs.loss === "number" ? ["clock"] : Object.keys(def.finishMs.loss);
  const outcomes: RoundOutcome[] = [
    { result: "win" },
    ...causes.map((cause) => ({ result: "loss" as const, cause })),
  ];
  for (const outcome of outcomes) {
    const length = finishLength(def.finishMs, outcome);
    if (def.kind === "puzzle") {
      assert(length >= 2000, type);
      puzzles++;
      continue;
    }
    for (const still of [false, true]) {
      // Supply an already decided outcome. No sim, answer or grade is needed to time the picture.
      const release = armRoundEnd(type, type, { ...def, outcome: () => outcome }, still, () => {});
      try {
        const send = holdRoundEnd({}, 0);
        const { run } = roundEndFacts(type);
        assert(run, type);
        const finish = still ? ROUND_END_STILL_MS : length;
        assert.equal(send, finish + (def.marquee ? ROUND_END_MARQUEE_MS : 0), type);
        const facts: RoundEndFactsNow = {
          definition: def,
          puzzle: { type } as PuzzleData,
          run,
          still,
          now: run.at,
          ended: null,
          correct: null,
          score: null,
          landed: false,
          offline: false,
          closesAt: undefined,
          needsResult: false,
          tapped: false,
        };
        const first = stepRoundEnd(ROUND_END_START, facts);
        assert.equal(first.phase, "finish", type);
        const last = stepRoundEnd(first, { ...facts, now: run.at + finish - 1 });
        assert.equal(last.phase, "finish", type);
        const clear = still ? 0 : def.marquee ? 480 : 600;
        const arrival = run.at + send + clear;
        const waiting = stepRoundEnd(last, { ...facts, now: arrival - 1 });
        assert.equal(waiting.phase, def.marquee ? "marquee" : "finish", type);
        assert(Math.abs(nextRoundEndAt(waiting, facts)! - arrival) < 0.01, type);
        assert.equal(stepRoundEnd(waiting, { ...facts, now: arrival + 0.01 }).phase, "box", type);
        const due = run.at + send;
        const tight = {
          ...facts,
          now: due + 0.01,
          closesAt: due + ROOM_REVEAL_MIN_MS + ROOM_BOX_MS,
        };
        assert.equal(stepRoundEnd(last, tight).phase, "box", type);
        runs++;
      } finally {
        release();
        cancelSting();
      }
    }
  }
}
console.log(
  `PASS finish-visibility-check, ${ACTIVE_PUZZLE_TYPES.length} games, ${runs} run cases and ${puzzles} puzzle outcomes`,
);
