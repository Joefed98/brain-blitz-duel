/**
 * Records meteor-loops-check's legacy fixture (scripts/fixtures/meteor-loops-legacy.json.gz): Meteor runs on every stamp
 * before snakeRev 18 (the bright tail and its loops, 22 Dec 2026): snakeRev 17 and 16 at every level as rooms dealt them,
 * snakeRev 15 at every level, and Normal runs on snakeRev 14 down to 1 and on an unstamped round. Each run keeps the dealt
 * puzzle, the answer, the server's whole grade and the final checkpoint (scripts/ladder-legacy-lib.ts).
 *
 * Players: the skill-band bot at weak, average and elite, and a seeded random swiper. Recorded once on unmodified main
 * 73e2e2bc, before any snakeRev 18 code; never re-record over it (it refuses to).
 *
 *   bun scripts/meteor-loops-legacy-record.ts
 */
import { existsSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { SNAKE_INPUT_TURN } from "../src/lib/arcade/snake";
import { gradeAnswer } from "../src/lib/duel/gradeAnswer.server";
import { setDealPin } from "../src/lib/duel/dealEra";
import type { PuzzleData } from "../src/lib/duel/types";
import type { Level } from "../src/lib/levels/levels";
import { playDealt } from "./d5-ladder-lib";
import { finalCheckpoint, playEvents, seededEvents, stableExtraOf, type LadderLegacyRun } from "./ladder-legacy-lib";
import { dealAt } from "./level-tune";

export const METEOR_LOOPS_LEGACY = "scripts/fixtures/meteor-loops-legacy.json.gz";

const LEVELS: readonly Level[] = ["easy", "normal", "hard", "expert"];

/** A swipe every 12–60 ticks in a random direction. */
const random = (seed: number) => {
  let next = 12;
  return seededEvents(seed, 3600, (rand, t) => {
    if (t < next) return null;
    next = t + 12 + Math.floor(rand() * 49);
    return { k: SNAKE_INPUT_TURN, a: Math.floor(rand() * 4), b: 0, c: 0, d: 0 };
  });
};

if (import.meta.main) {
  if (existsSync(METEOR_LOOPS_LEGACY)) throw new Error(`${METEOR_LOOPS_LEGACY} exists: it is recorded once, on the code before snakeRev 18`);
  const runs: LadderLegacyRun[] = [];
  const add = (level: Level, n: number, kind: string, puzzle: PuzzleData, raw: string) => {
    const g = gradeAnswer(puzzle, raw, 0);
    runs.push({ level, n, kind, puzzle, raw, score: g.score, isCorrect: g.isCorrect, extra: stableExtraOf(g.extra), checkpoint: finalCheckpoint("snake", puzzle, raw) });
  };
  const playAll = async (level: Level, n: number, puzzle: PuzzleData) => {
    for (const skill of ["weak", "average", "elite"] as const) add(level, n, skill, puzzle, (await playDealt("snake", puzzle, skill)).raw);
    add(level, n, "random", puzzle, playEvents("snake", puzzle, random(Number((puzzle as { seed?: number }).seed ?? 0) + n)).raw);
  };
  const dealt = async (rev: number, deals: number) => {
    for (const level of LEVELS)
      for (let n = 0; n < deals; n++) {
        const puzzle = dealAt("snake", level, 9_000 + n);
        if ((puzzle as { snakeRev?: number }).snakeRev !== rev) throw new Error(`${level}: expected snakeRev ${rev}`);
        await playAll(level, 9_000 + n, puzzle);
      }
  };
  await dealt(17, 4);
  setDealPin("snakePreOvercharge", true);
  await dealt(16, 2);
  setDealPin("snakePreLadder", true);
  await dealt(15, 1);
  for (let rev = 14; rev >= 0; rev--)
    for (let n = 0; n < 2; n++) {
      const seed = 1_000_003 * (n + 1) + rev * 7919;
      await playAll("normal", -1, { type: "snake", seed, ...(rev ? { snakeRev: rev } : {}) } as unknown as PuzzleData);
    }
  writeFileSync(METEOR_LOOPS_LEGACY, gzipSync(JSON.stringify({ game: "snake", recordedOn: "unmodified main 73e2e2bc, before snakeRev 18", runs })));
  console.log(`wrote ${runs.length} runs → ${METEOR_LOOPS_LEGACY}; scores ${runs.map((r) => r.score).join(" ")}`);
}
