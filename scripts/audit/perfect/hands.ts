/** Good and great are the repository's existing seeded player models. */
import { deepStrictEqual, strictEqual } from "node:assert";
import { generatePuzzle } from "../../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../../src/lib/duel/random";
import type { PuzzleType } from "../../../src/lib/duel/types";
import { levelsOf } from "../../../src/lib/levels/gameLevels";
import { KITS } from "../../puzzle-fairness/kits";
import { runPlay } from "../../puzzle-fairness/run";
import { replayAudit } from "./replay";

const game = process.argv[2] as PuzzleType;
const n = Number(process.argv[3] ?? 32);
const kit = KITS[game];
if (!kit || !Number.isInteger(n) || !(n > 0))
  throw Error("Pass a game with a hand kit and a positive seed count");
const audit = replayAudit();
for (const level of levelsOf(game)) {
  const scores = { good: 0, great: 0, near: 0 };
  const tops = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const seed = 41030 + 7919 * i;
    const deal = () =>
      withSeededRandom(seed, () => generatePuzzle(game, { bankSeed: seed, level }));
    const puzzle = deal();
    strictEqual(puzzle.type, game);
    deepStrictEqual(puzzle, deal(), "The same seed must deal the same puzzle");
    for (const [index, skill] of (["good", "great", "near"] as const).entries()) {
      const { answer, msRemaining } = runPlay(kit, puzzle, seed, skill);
      const grade = audit.grade(puzzle, answer, msRemaining, undefined, msRemaining);
      scores[skill] += grade.score;
      if (grade.score === 200) tops[index]!++;
    }
  }
  const means = [scores.good, scores.great, scores.great - scores.good, scores.near].map((v) =>
    (v / n).toFixed(2),
  );
  console.log(game, level, n, "good great gap near", means.join(" "), "200s", tops.join(" "));
}
audit.close();
