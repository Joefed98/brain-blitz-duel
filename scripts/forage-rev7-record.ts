/**
 * Records Forage wordHuntRev 7 (scripts/fixtures/forage-rev7-legacy.json.gz) on the commit BEFORE wordHuntRev 8, so
 * forage-clock-check can prove it untouched: on fixed seeds at every level, the deal as rooms and Practice made it, and the
 * grade of an everyday run at every point a phone could send it, plain (what every phone sent on rev 7) and with a draft
 * timeline (which no rev 7 phone sent, but the grader reads).
 *
 *   bun scripts/forage-rev7-record.ts <out.json.gz>     (run in a checkout of the base commit)
 *
 * It imports nothing rev 8 added, so it runs on the base as it is.
 */
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

import { splitTimeline } from "../src/lib/duel/standard/timeline";
import type { WordHuntPuzzleData } from "../src/lib/duel/types";
import { FORAGE_PLAY } from "../src/lib/duel/wordPlay/forage";
import type { Level } from "../src/lib/levels/levels";
import { forageRun } from "./forage-play-bank";
import { gradeAt, playDeal, PLAY_LEVELS } from "./word-play-lib";

export const FORAGE_REV7_SEEDS = [7, 2024, 31337, 900001, 5];

export interface ForageCase {
  level: Level;
  seed: number;
  puzzle: WordHuntPuzzleData;
  grades: { answer: string; usedMs: number; graded: unknown }[];
}

/** An everyday run's answers: whole, half way and three words, then nothing, a non-word and a repeat. */
export function forageRev7Answers(p: WordHuntPuzzleData, level: Level): string[] {
  const { answer } = forageRun(p, level, 1);
  const { body } = splitTimeline(answer);
  const words = body.split(",");
  return [answer, body, words.slice(-Math.ceil(words.length / 2)).join(","), words.slice(-3).join(","), "", "ZZZZ:0-1-2-3", `${words[0]},${body}`];
}

if (import.meta.main) {
  const cases: ForageCase[] = [];
  for (const level of PLAY_LEVELS)
    for (const seed of FORAGE_REV7_SEEDS) {
      const puzzle = playDeal("wordhunt", level, seed);
      const { timeLimitMs: L, fullByMs: F } = FORAGE_PLAY[level];
      const grades = forageRev7Answers(puzzle, level).flatMap((answer) => [0, F, Math.round((F + L) / 2), L - 500, L].map((usedMs) => ({ answer, usedMs, graded: gradeAt(puzzle, answer, usedMs, L) })));
      cases.push({ level, seed, puzzle, grades });
    }
  writeFileSync(process.argv[2]!, gzipSync(JSON.stringify({ cases }), { level: 9 }));
  console.log(`${cases.length} deals, ${cases.reduce((n, c) => n + c.grades.length, 0)} grades`);
}
