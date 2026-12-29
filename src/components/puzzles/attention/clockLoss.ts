import type { PuzzleRoundEnd, RoundOutcome } from "@/lib/roundEnd/types";

/**
 * The outcome of a game that only the clock can end short (outcomes.data.ts): the stored verdict, with every loss named
 * "clock", also when the stage sends its own answer as the time runs out.
 */
export const clockLoss = (end: PuzzleRoundEnd): RoundOutcome | null => (end.correct === false ? { result: "loss", cause: "clock" } : null);
