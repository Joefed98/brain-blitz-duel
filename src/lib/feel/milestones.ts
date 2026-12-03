/**
 * Combo milestones (lane C, PR C2, Joe's decision of 29 Nov 2026): the words that burst across the play area as a
 * combo builds, and the steps the play area's frame charges through. One table, so Joe can tune it. The words live in
 * src/lib/words/tiers.ts (every tier word in one file, stage 8 PR 1).
 */
import { COMBO_WORDS } from "@/lib/words/tiers";

export interface Milestone {
  /** The combo count that reaches it. */
  at: number;
  /** The big word. */
  word: string;
}

export const COMBO_MILESTONES: readonly Milestone[] = [
  { at: 3, word: COMBO_WORDS[0] },
  { at: 5, word: COMBO_WORDS[1] },
  { at: 8, word: COMBO_WORDS[2] },
  { at: 12, word: COMBO_WORDS[3] },
];

/** The frame's charge for a combo: how many milestones it has reached (0 to the table's length). */
export function chargeLevel(combo: number): number {
  let level = 0;
  for (const m of COMBO_MILESTONES) if (combo >= m.at) level += 1;
  return level;
}

/** The highest milestone a rise from `before` to `after` passes (a jump past two shows the higher), else null. */
export function milestoneCrossed(before: number, after: number): Milestone | null {
  let hit: Milestone | null = null;
  for (const m of COMBO_MILESTONES) if (before < m.at && after >= m.at) hit = m;
  return hit;
}

/** From this level the frame crackles with the bolt motif's arcs. */
export const CRACKLE_FROM_LEVEL = 3;
