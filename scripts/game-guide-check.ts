/**
 * game-guide-check (speed fix F1, Dec 2026; docs/audit-dec-2026/speed-and-smoothness.md). Proves:
 *  1. src/components/games/gameGuide.data.ts is what scripts/game-guide.ts writes from the help copy
 *     (run it after changing a GOAL or HOW line in instructions.ts or a Speed level's lines);
 *  2. gameMeta.ts's gameGuide gives, for every game in the help copy at every level it offers, exactly the goal and
 *     how-to lines the help copy gives (the Games catalogue and a game's page read the generated lines);
 *  3. the Games route's own code no longer imports the help copy or the arcade band table: gameMeta.ts and the
 *     signature beat (fx/signature.ts) don't import instructions.ts or bandParts.ts, the game loader builds a
 *     definition (registerDefinition.ts, with the help copy) through a dynamic import, and the practice route draws
 *     the round's screens through practiceRound.tsx (loaded beside the deal), never statically.
 */
import { readFileSync } from "node:fs";
import { isDeepStrictEqual } from "node:util";

import { computeGameGuide, FILE, guideSource } from "./game-guide";
import { gameGuide } from "../src/components/games/gameMeta";
import { PUZZLE_INSTRUCTIONS } from "../src/lib/duel/instructions";
import { levelsOf } from "../src/lib/levels/gameLevels";
import type { PuzzleType } from "../src/lib/duel/types";

const failures: string[] = [];
let passes = 0;
function check(ok: boolean, name: string): void {
  if (ok) passes++;
  else failures.push(name);
}

check(readFileSync(FILE, "utf8") === guideSource(), `${FILE} is what scripts/game-guide.ts writes (run it)`);

let pairs = 0;
for (const type of Object.keys(PUZZLE_INSTRUCTIONS)) {
  for (const level of levelsOf(type)) {
    pairs++;
    check(
      isDeepStrictEqual(gameGuide(type as PuzzleType, level), computeGameGuide(type, level)),
      `${type} at ${level}: gameGuide gives the help copy's goal and how-to lines`,
    );
  }
}
check(pairs > 90, `every game in the help copy at every level (${pairs} pairs)`);
check(isDeepStrictEqual(gameGuide("not-a-game" as PuzzleType), { goal: "", how: [] }), "an unknown game: no lines");

const imports = (file: string) =>
  [...readFileSync(file, "utf8").matchAll(/^import\s+(?!type\b)[^;]*?from\s+"([^"]+)"/gms)].map((m) => m[1]!);
const meta = imports("src/components/games/gameMeta.ts");
check(!meta.some((m) => /duel\/instructions$/.test(m)), "gameMeta.ts doesn't import the help copy");
const sig = imports("src/lib/fx/signature.ts");
check(!sig.some((m) => /arcade\/bandParts$/.test(m)), "fx/signature.ts doesn't import bandParts.ts (every arcade sim)");
const route = imports("src/routes/practice.tsx");
check(!imports("src/lib/duel/gameLoader.ts").some((m) => /registerDefinition$/.test(m)), "gameLoader.ts builds definitions through a dynamic import (registerDefinition.ts holds the help copy)");
for (const heavy of ["lib/duel/puzzleDemo", "components/duel/SaveDemoButton", "components/duel/AnswerReveal", "components/duel/RoundIntro", "components/duel/GameParts", "components/duel/PuzzleInstructions", "components/duel/IntroDemo"]) {
  check(!route.some((m) => m.endsWith(heavy)), `the practice route doesn't import ${heavy} statically (practiceRound.tsx)`);
}

if (failures.length) {
  for (const f of failures) console.log(`FAIL  ${f}`);
  console.log(`game-guide-check: ${passes} passed, ${failures.length} FAILED`);
  process.exit(1);
}
console.log(`game-guide-check: all ${passes} passed`);
