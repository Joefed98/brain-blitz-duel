/** The games this review covers, from the code: every playable game (catalogue.ts) that is not on the Ranked roster (rankedRoster.ts). */
import { isPlayable, PUZZLE_TYPES } from "../../src/lib/duel/catalogue";
import { RANKED_ROSTER } from "../../src/lib/duel/rankedRoster";
import type { PuzzleType } from "../../src/lib/duel/types";

export const OTHERS: readonly PuzzleType[] = PUZZLE_TYPES.filter((t) => isPlayable(t) && !RANKED_ROSTER.includes(t));
