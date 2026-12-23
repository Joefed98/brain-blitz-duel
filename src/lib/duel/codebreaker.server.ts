/**
 * Codebreaker's deal (Dec 2026, codebreakerRev 1), server only. One call draws the code from the room seed (the caller
 * salts it by type, as every generator's seed is: generate.server.ts `gameSeed`), uniform over the level's codes: the
 * oracle cracks every code within the level's par (codebreakerOracle.ts, proved by codebreaker-check), so no code is
 * kept back and nothing about the deal narrows the code. The code goes to the private half (secrets.ts).
 */
import { seededRng } from "./seededRng";
import { codebreakerDealProblems, codebreakerShape, type CodebreakerPuzzleData } from "./codebreaker";
import { codebreakerLevelOf, type CodebreakerLevelName } from "./codebreakerLevels";

export function generateCodebreaker(seed: number, levelName?: CodebreakerLevelName | null): CodebreakerPuzzleData {
  const level = codebreakerLevelOf(levelName);
  const rng = seededRng(seed);
  const code: number[] = [];
  while (code.length < level.pegs) {
    const c = rng.below(level.colours);
    if (!level.repeats && code.includes(c)) continue;
    code.push(c);
  }
  const puzzle: CodebreakerPuzzleData = {
    type: "codebreaker",
    ...codebreakerShape(level),
    code,
    ...(level.name !== "normal" ? { level: level.name } : {}),
  };
  const problems = codebreakerDealProblems(puzzle);
  if (problems.length) throw new Error(`codebreaker deal broke its rules: ${problems.join("; ")}`);
  return puzzle;
}
