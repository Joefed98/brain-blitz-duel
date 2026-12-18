import type { GameLevels } from "../gameLevels";
import type { Level } from "../levels";
import { THIEF_LEVELS, THIEF_LEVEL_ABOUT } from "@/lib/duel/wordThiefLevels";

/**
 * Word Thief's levels (Dec 2026, thiefRev 1): the table is src/lib/duel/wordThiefLevels.ts (plain data, the deal reads
 * it). Every level's deal is proved to hold goal + bonus for the oracle, and to reach 200 through the server's grade
 * (scripts/wordthief-check.ts). Words are open answers, so the proof is the oracle's line, not one solution.
 */
const PROOF = { proof: "scripts/wordthief-check.ts" } as const;

export const WORDTHIEF_LEVELS: GameLevels | null = {
  levels: {
    easy: { settings: { ...THIEF_LEVELS.easy }, oneSolution: PROOF },
    hard: { settings: { ...THIEF_LEVELS.hard }, oneSolution: PROOF },
    expert: { settings: { ...THIEF_LEVELS.expert }, oneSolution: PROOF },
  },
};

/** One plain line per level beyond Normal (the game page, the intro and the help). */
export const WORDTHIEF_LEVEL_ABOUT: Partial<Record<Exclude<Level, "normal">, string>> = {
  easy: THIEF_LEVEL_ABOUT.easy,
  hard: THIEF_LEVEL_ABOUT.hard,
  expert: THIEF_LEVEL_ABOUT.expert,
};
