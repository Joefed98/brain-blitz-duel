import { withDealOptions } from "../src/lib/duel/dealEra";
import { gzipSync, gunzipSync } from "node:zlib";
import { writeFileSync, readFileSync } from "node:fs";
import { deepStrictEqual } from "node:assert";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { stableExtra } from "./d5-levels-legacy-record";
import { dealAt } from "./level-tune";
import { ALL_LEVELS, playDealt } from "./d5-ladder-lib";
import { HUMAN_LIMITS } from "./arcade-skill-bands/human";
import type { PuzzleData } from "../src/lib/duel/types";
// Captured at beeb3fe17 before revision 17. The recorder refuses a later live stamp.
const file = "scripts/fixtures/cross16-base.json.gz";
function graded(puzzle: PuzzleData, raw: string) {
  const g = gradeAnswer(puzzle, raw, 0);
  return { puzzle, raw, score: g.score, isCorrect: g.isCorrect, extra: stableExtra(g.extra) };
}
if (process.argv.includes("--record")) {
  const cases = [];
  for (const game of ["cross"] as const)
    for (const level of ALL_LEVELS)
      for (const who of ["weak", "average", "great", "near", "perfect"] as const) {
        const puzzle = dealAt(game, level, 8080);
        deepStrictEqual("crossRev" in puzzle && puzzle.crossRev, 16);
        const { raw } = await playDealt(game, puzzle, who, HUMAN_LIMITS);
        cases.push(graded(puzzle, raw));
        console.log(game, level, who, puzzle, cases.at(-1)?.score);
      }
  writeFileSync(file, gzipSync(JSON.stringify(cases)), { flag: "wx" });
} else {
  const cases = JSON.parse(gunzipSync(readFileSync(file)).toString());
  for (const c of cases) {
    const { type, level } = c.puzzle;
    deepStrictEqual(
      JSON.parse(
        JSON.stringify(
          withDealOptions({ pins: ["crossPreFast"] }, () => dealAt(type, level ?? "normal", 8080)),
        ),
      ),
      c.puzzle,
    );
    deepStrictEqual(JSON.parse(JSON.stringify(graded(c.puzzle, c.raw))), c);
  }
  console.log(cases.length, "legacy grades match beeb3fe17");
}
