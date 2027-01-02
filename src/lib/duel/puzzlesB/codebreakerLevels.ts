/**
 * Codebreaker's level table on codebreakerRev 3 (codebreaker.ts beside this holds the rest). In a file of its own because the
 * level registry (levels/gameLevels.ts) is read by code that must not reach scoring, such as the push notices.
 */
import type { CodebreakerLevelName } from "../codebreakerLevels";

export interface CodebreakerProbesLevel {
  pegs: number;
  colours: number;
  repeats: boolean;
  tries: number;
  /** The target: a player who sees only the marks can always crack the code within it (proved on every deal). */
  par: number;
  timeLimitMs: number;
  fullByMs: number;
  /** The first free row's shape, before its colours and places are dealt. */
  opening: readonly number[];
  /** Codes still possible after both free rows, fewest and most. */
  left: readonly [number, number];
}

/** Trial values, for Joe's tuning. Speed 30, tries 20 and the unfinished 130 are CODEBREAKER_AGREED's. */
export const CODEBREAKER_PROBES_LEVELS: Readonly<Record<CodebreakerLevelName, CodebreakerProbesLevel>> = {
  easy: { pegs: 3, colours: 6, repeats: false, tries: 5, par: 3, timeLimitMs: 60_000, fullByMs: 20_000, opening: [0, 1, 2], left: [5, 10] },
  normal: { pegs: 4, colours: 6, repeats: true, tries: 6, par: 3, timeLimitMs: 75_000, fullByMs: 30_000, opening: [0, 0, 1, 1], left: [16, 56] },
  hard: { pegs: 5, colours: 7, repeats: true, tries: 7, par: 4, timeLimitMs: 90_000, fullByMs: 45_000, opening: [0, 0, 1, 1, 2], left: [60, 400] },
  expert: { pegs: 6, colours: 8, repeats: true, tries: 8, par: 5, timeLimitMs: 110_000, fullByMs: 60_000, opening: [0, 0, 1, 1, 2, 2], left: [300, 1_800] },
};

/** The level pace's codes (paceRev 1, 2 Jan 2027): Hard is four pegs in eight colours and Expert five in seven, so a good player can crack each inside its clock. */
export const CODEBREAKER_PACE_LEVELS: Readonly<Record<CodebreakerLevelName, CodebreakerProbesLevel>> = {
  ...CODEBREAKER_PROBES_LEVELS,
  hard: { pegs: 4, colours: 8, repeats: true, tries: 7, par: 4, timeLimitMs: 90_000, fullByMs: 45_000, opening: [0, 1, 2, 3], left: [60, 300] },
  expert: { ...CODEBREAKER_PROBES_LEVELS.hard, tries: 7 },
};
