/**
 * The three players the puzzle levels are measured by (2 Jan 2027, docs/design/difficulty/puzzle-levels-jan-2027.md):
 * a beginner, a good player and a master. Script-only: floats and Math are fine; nothing here is imported by the app.
 *
 * `pace` multiplies a good player's seconds a decision; `err` is the chance a decision is a mistake (a wrong move, guess or
 * tap); reactions are for the games played against the clock. Good and master are the repo's own good and near-perfect
 * players (scripts/puzzle-fairness/kit.ts SKILLS), the master held to the human limits (0.25 s to react, 0.15 s a tap).
 * The beginner is slower than the repo's average player (1.7) and slips as often: a newcomer who has read the rules.
 */
import { SKILLS, type Skill } from "../puzzle-fairness/kit";

export const PEOPLE3 = ["beginner", "good", "master"] as const;
export type Person = (typeof PEOPLE3)[number];

export const PERSON_SKILL: Readonly<Record<Person, Skill>> = {
  beginner: { level: "average", pace: 2.1, err: 0.2, reactionMs: 340, reactionSd: 65 },
  good: SKILLS.good,
  master: { level: "near", pace: 0.5, err: 0.015, reactionMs: 250, reactionSd: 25 },
};
