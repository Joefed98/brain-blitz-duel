/** Shared by attention-play-check's sections (the Attention gameplay build, 22 Dec 2026). Script-only. */
import { generatePuzzle } from "../../src/lib/duel/generate.server";
import { gradeAnswer } from "../../src/lib/duel/gradeAnswer.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import { FULL_DEPTH } from "../check-depth";
import type { Graded } from "../../src/lib/duel/grade";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";

export const LEVELS = ["easy", "normal", "hard", "expert"] as const;
export type LevelName = (typeof LEVELS)[number];
export type Fail = (message: string) => void;

export const norm = (v: unknown) => JSON.stringify(v ?? null);
export const dealAt = (type: PuzzleType, level: string, seed: number): PuzzleData =>
  withSeededRandom(seed, () => generatePuzzle(type, (level === "normal" ? { bankSeed: seed } : { bankSeed: seed, level }) as never));
export const extraOf = (g: Graded) => (g.extra ?? {}) as Record<string, unknown>;
/** Deals a level at quick depth, or at full depth. */
export const dealsPerLevel = (quick: number, full: number) => (FULL_DEPTH ? full : quick);
export { gradeAnswer };
