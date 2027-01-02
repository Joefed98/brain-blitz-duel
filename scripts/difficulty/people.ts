/**
 * The three players the puzzle levels are measured by (2 Jan 2027, docs/design/difficulty/puzzle-levels-jan-2027.md):
 * a beginner, a good player and a master. Script-only: floats and Math are fine; nothing here is imported by the app.
 *
 * `pace` multiplies a good player's seconds a decision; `err` is the chance a decision is a mistake (a wrong move, guess or
 * tap); reactions are for the games played against the clock. Good and master are the repo's own good and near-perfect
 * players (scripts/puzzle-fairness/kit.ts SKILLS), the master held to the human limits (0.25 s to react, 0.15 s a tap).
 * The beginner is slower than the repo's average player (1.7) and slips as often: a newcomer who has read the rules.
 */
import { usesLevelPace } from "../../src/lib/duel/levelPace";
import { personSeconds } from "../../src/lib/duel/logicHuman.server";
import type { PuzzleData } from "../../src/lib/duel/types";
import { atLevel, LEVEL_THINK, SKILLS, type Skill } from "../puzzle-fairness/kit";

export const PEOPLE3 = ["beginner", "good", "master"] as const;
export type Person = (typeof PEOPLE3)[number];

export const PERSON_SKILL: Readonly<Record<Person, Skill>> = {
  beginner: { level: "average", pace: 2.1, err: 0.2, reactionMs: 340, reactionSd: 65 },
  good: SKILLS.good,
  master: { level: "near", pace: 0.5, err: 0.015, reactionMs: 250, reactionSd: 25 },
};

/**
 * The repo's players think longer over each move on Hard and Expert by the level's name alone (kit.ts LEVEL_THINK), which
 * was set on the boards those levels dealt then. Where the level pace deals other boards, that extra thinking is scaled by
 * how deep the new board really is: the person-style solver's seconds on it (logicHuman.server.ts), between Normal's median
 * and the level's own median on its older boards (40 deals each). An older board, or one at the older median, is unchanged.
 */
const DEPTH_MEDIANS: Readonly<Record<string, Readonly<Record<"normal" | "hard" | "expert", number>>>> = {
  tents: { normal: 9.3, hard: 15.4, expert: 18.8 },
  shikaku: { normal: 10.5, hard: 13.6, expert: 16.6 },
  trail: { normal: 31.6, hard: 43.8, expert: 57.7 },
  fences: { normal: 17.1, hard: 28.6, expert: 44.6 },
  bridges: { normal: 7, hard: 10.2, expert: 15.5 },
  fillomino: { normal: 43.3, hard: 95.5, expert: 111 },
};

export function atBoardDepth(skill: Skill, puzzle: PuzzleData, level: string): Skill {
  const at = DEPTH_MEDIANS[puzzle.type];
  if (!at || (level !== "hard" && level !== "expert") || !usesLevelPace(puzzle)) return skill;
  const share = Math.max(0, Math.min(1, (personSeconds(puzzle) - at.normal) / (at[level] - at.normal)));
  // Trail's measured player thinks on the shared factors, not the kit's own (pattern-logic-human.ts).
  const own = puzzle.type === "trail" ? LEVEL_THINK[level]! : atLevel(skill, puzzle).pace / skill.pace;
  return { ...skill, pace: (skill.pace * (1 + (own - 1) * share)) / own };
}
