/**
 * Shared pieces of the arcade difficulty table (2 Jan 2027; docs/arcade-difficulty-jan2027.md): three computer players
 * of three strengths on real deals of every level, scored by the server's own grade.
 *
 * The strengths are the skill-band players (scripts/arcade-skill-bands/human.ts), all held to Joe's human limits (about
 * 0.25 s to react, 0.15 s to move a finger), so no player here is quicker than a person:
 *   beginner  the "weak" player: slow, often distracted, one decision in six is wrong
 *   good      the "good" player: steady hands, one decision in twenty is wrong
 *   master    the "elite" player: precise, plans ahead, almost never slips
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { generatePuzzle, gradeAnswer } from "../../src/lib/duel/generate.server";
import { withSeededRandom } from "../../src/lib/duel/random";
import type { PuzzleData, PuzzleType } from "../../src/lib/duel/types";
import type { Level } from "../../src/lib/levels/levels";
import { roomSeed } from "../arcade-skill-bands/games";
import { Human, HUMAN_LIMITS, type SkillLevel } from "../arcade-skill-bands/human";

export const STRENGTHS = ["beginner", "good", "master"] as const;
export type Strength = (typeof STRENGTHS)[number];
export const SKILL_OF: Record<Strength, SkillLevel> = { beginner: "weak", good: "good", master: "elite" };

export const personFor = (type: string, seed: number, strength: Strength): Human => new Human(type, seed, SKILL_OF[strength], HUMAN_LIMITS);

/** What a player hands back: the log as the phone sends it, and for a race the seconds left on the clock at the line (null: not home). */
export interface Play {
  raw: string;
  spare?: number | null;
}
export type Player = (puzzle: any, strength: Strength, level: Level) => Play;

/** The n-th real deal of a game at a level, as a room deals it. */
export function dealAt(type: PuzzleType, level: Level, n: number): PuzzleData {
  const seed = roomSeed(n);
  return withSeededRandom(seed, () => generatePuzzle(type, { bankSeed: seed, ...(level !== "normal" ? { level } : {}) }));
}

/** The stored score: the server's replay of the log on the dealt puzzle. */
export const serverScore = (puzzle: PuzzleData, raw: string): number => gradeAnswer(puzzle, raw, 0).score;

export const median = (xs: readonly number[]): number => {
  if (!xs.length) return Number.NaN;
  const s = [...xs].sort((a, b) => a - b);
  return (s[Math.floor((s.length - 1) / 2)]! + s[Math.ceil((s.length - 1) / 2)]!) / 2;
};
export const quantile = (xs: readonly number[], f: number): number => [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) * f)]!;
