/** Independent boundary checks on real live and queued practice grades. Never connects to a database. */
import assert from "node:assert/strict";
import { callServerFn, installServerFnPlugin } from "./server-fn-harness";
import { generatePuzzle, gradeAnswer } from "../src/lib/duel/generate.server";
import { challengeById, evaluateChallenge } from "../src/lib/duel/practiceChallenges";
import { challengeState, recordPracticeGoals, readGoals } from "../src/lib/duel/practiceGoals";
import { withSeededRandom } from "../src/lib/duel/random";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { encodeSudoku } from "../src/lib/duel/logic";
import { splitPuzzle } from "../src/lib/duel/secrets";
import { openDeal, pubDigest, seal, sealDeal } from "../src/lib/duel/practiceSeal.server";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { KITS } from "./puzzle-fairness/kits";
import { makeRng, SKILLS, hashText } from "./puzzle-fairness/kit";
import { asPhoneSends } from "./standard-lib";

delete process.env["SUPABASE_SERVICE_ROLE_KEY"];
process.env["SUPABASE_URL"] = "http://127.0.0.1:1";
process.env["PRACTICE_SEAL_KEY"] = crypto.randomUUID();
await installServerFnPlugin();
const { practiceGradeFn, practiceGradeQueuedFn } = await import("../src/lib/duel/practice.functions");
let cases = 0;
for (const [type, id, deadline, max, old] of [
  // The deadlines follow the goals since the level pace (2 Jan 2027): 14 s and 32 s (30 and 45 s before; 17 s in its first lap).
  ["target", "target.countdown", 14000, 30, false],
  ["sudoku", "sudoku.speed", 32000, 30, false],
  ["target", "target.countdown", 14000, 35, true],
] as const) {
  const challenge = challengeById(id)!;
  for (const seed of [6100, 6107, 6114, 6121]) {
    const puzzle = withDealOptions({ pins: old ? ["preNumberRedesign"] : [] }, () =>
      withSeededRandom(seed, () => generatePuzzle(type, { bankSeed: seed })));
    const limit = puzzleTimeLimitMs(puzzle);
    const { pub, priv } = splitPuzzle(puzzle);
    const solve = puzzle.type === "sudoku" ? encodeSudoku(puzzle.solution) :
      asPhoneSends(puzzle, KITS.target!.play(puzzle, makeRng(hashText("speed:target:" + seed)), SKILLS.near, limit).steps).at(-1)!.answer;
    const historical = await seal({ ...priv, __pack: seed, __pub: await pubDigest(pub) });
    const opened = await openDeal(historical, pub);
    assert(opened && opened.classicClockRev === undefined);
    const legacy = await callServerFn(practiceGradeQueuedFn, { puzzle: pub, sealed: historical, answer: solve, msRemaining: limit - deadline }, null);
    assert.equal(legacy.status, "graded");
    assert.equal(legacy.classicClock, undefined);
    assert.equal(evaluateChallenge(challenge, { ...legacy, extra: JSON.parse(legacy.extraJson) }).met, type === "sudoku" || old);
    for (const queued of [true, false]) {
      for (const [elapsed, answer, expected] of [
        [deadline + 1, solve, false], [deadline - 1, "", false], [deadline, "invalid", false],
        [deadline, solve.slice(0, Math.floor(solve.length / 2)), false],
        [deadline, solve, true], [deadline - 1, solve, true],
      ] as const) {
        const sealed = await sealDeal(pub, priv, queued ? { __pack: seed } : { __dealtAt: Date.now() });
        const data = { puzzle: pub, sealed, answer, msRemaining: limit - elapsed };
        const result = await callServerFn(queued ? practiceGradeQueuedFn : practiceGradeFn, data, null);
        const extra = JSON.parse(result.extraJson);
        const original = gradeAnswer(puzzle, answer, limit - elapsed);
        assert.equal(result.score, original.score);
        assert.equal(result.isCorrect, original.isCorrect);
        assert.deepEqual(extra, JSON.parse(JSON.stringify(original.extra ?? null)));
        assert.equal(result.classicClock.rev, 1);
        if (answer === solve) {
          assert.equal(result.classicClock.elapsedMs, elapsed);
          // Exact's speed falls the moment its goal's time passes; Box Six's rounds to full for longer, so its goal reads the clock.
          const late = type === "target" && !old && elapsed > deadline;
          assert(late ? extra.parts.speed < max : extra.parts.speed === max);
        }
        const evaluation = evaluateChallenge(challenge, { ...result, extra });
        assert.equal(evaluation.met, expected, JSON.stringify({ type, old, seed, elapsed, queued, evaluation, extra }));
        const before = readGoals().challenges[id]?.done;
        recordPracticeGoals(type, result.score, extra, null, undefined, result.classicClock);
        assert.equal(challengeState(challenge).status === "done", Boolean(before) || expected);
        if (before) assert.equal(readGoals().challenges[id]?.done, before);
        cases++;
      }
    }
  }
}
console.log("PASS", cases, "live and queued deadline cases plus 12 pre-upgrade tokens");
