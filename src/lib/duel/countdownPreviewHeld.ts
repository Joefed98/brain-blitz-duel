import type { PuzzleType } from "@/lib/duel/types";

/**
 * Games with no picture of the board behind the 3-2-1 (components/moments/CountdownPreview.tsx): their first moment is
 * itself something the round gives you a limited time to look at, so showing it early would lengthen the look.
 * Matchmaker: every card is face up for its opening look, then turned down.
 */
export const COUNTDOWN_PREVIEW_HELD: ReadonlySet<PuzzleType> = new Set<PuzzleType>(["pairmatch"]);
