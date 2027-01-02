/**
 * The proof that the level pace (paceRev 1, 2 Jan 2027, src/lib/duel/levelPace.ts) changes no older round, shared by its
 * recorder and its check: what is dealt (three room seeds at every level of every live puzzle) and what is answered (nothing;
 * a beginner's, a good player's and a master's run as their phones would send them, scripts/difficulty/).
 */
import { createHash } from "node:crypto";
import { puzzleTimeLimitMs } from "../src/lib/duel/catalogue";
import { withDealOptions } from "../src/lib/duel/dealEra";
import { gradeAnswer } from "../src/lib/duel/generate.server";
import { levelsOf } from "../src/lib/levels/gameLevels";
import { LEVELS, type Level } from "../src/lib/levels/levels";
import type { PuzzleData, PuzzleType } from "../src/lib/duel/types";
import { LIVE_PUZZLES, play } from "./difficulty/measure";
import { PEOPLE3 } from "./difficulty/people";
import { dealAt } from "./level-tune";
import { lastSent } from "./standard-lib";

export const LEGACY_FIXTURE = new URL("./fixtures/level-pace-legacy.json.gz", import.meta.url);
/** The first lap's rounds (paceRev 1), recorded on 9bc8c56d2 before the second lap (paceRev 2, 2 Jan 2027). */
export const LEGACY_FIXTURE_2 = new URL("./fixtures/level-pace-1.json.gz", import.meta.url);
export const LEGACY_SEEDS = [101, 102, 103] as const;
export interface LegacyAnswer { answer: string; msLeft: number; grade: string }
export interface LegacyCase { type: PuzzleType; level: Level; n: number; puzzle: PuzzleData; answers: LegacyAnswer[] }

/** The deal as rooms made it before the level pace. */
export const dealBefore = (type: PuzzleType, level: Level, n: number): PuzzleData => withDealOptions({ pins: ["preLevelPace"] }, () => dealAt(type, level, n));
/** The deal as rooms made it on the first lap (paceRev 1). */
export const dealLapOne = (type: PuzzleType, level: Level, n: number): PuzzleData => withDealOptions({ pins: ["preLevelPace2"] }, () => dealAt(type, level, n));
/** The whole grade, less the one field that is the server's own stopwatch (how long its replay took). */
export const gradeHash = (puzzle: PuzzleData, answer: string, msLeft: number): string =>
  createHash("sha256").update(JSON.stringify(gradeAnswer(structuredClone(puzzle), answer, msLeft), (key, v: unknown) => (key === "replayMs" ? undefined : v))).digest("hex").slice(0, 20);

export function recordCase(type: PuzzleType, level: Level, n: number, dealt: (type: PuzzleType, level: Level, n: number) => PuzzleData = dealBefore): LegacyCase {
  const puzzle = JSON.parse(JSON.stringify(dealt(type, level, n))) as PuzzleData;
  const limit = puzzleTimeLimitMs(puzzle);
  const answers: LegacyAnswer[] = [];
  const keep = (answer: string, msLeft: number) => {
    if (!answers.some((a) => a.answer === answer && a.msLeft === msLeft)) answers.push({ answer, msLeft, grade: gradeHash(puzzle, answer, msLeft) });
  };
  keep("", 0);
  for (const person of PEOPLE3) {
    play(structuredClone(puzzle), person, n);
    const { answer, msLeft } = lastSent;
    keep(answer, msLeft);
    // The same work handed in at other times: the whole speed line is the older one.
    for (const share of [0.9, 0.55, 0.3, 0]) keep(answer, Math.round(limit * share));
  }
  return { type, level, n, puzzle, answers };
}
/** Every recorded level, in order. */
export const LEGACY_CELLS = LIVE_PUZZLES.flatMap((type) => LEVELS.filter((l) => levelsOf(type).includes(l)).map((level) => ({ type, level })));
