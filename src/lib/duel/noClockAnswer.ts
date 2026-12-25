/**
 * The answer drawn on a puzzle's own board (practice with no clock, 25 Dec 2026): null always, except on a no-clock round
 * whose answer the server has sent because the player asked for it. Box Six and Gridlock draw it on the board itself, as
 * signed (r2-nc-8, r2-nc-9). Display only.
 */
import { createContext, useContext } from "react";

import type { PuzzleData } from "./types";

export const NoClockAnswerContext = createContext<PuzzleData | null>(null);

export function useNoClockAnswer<T extends PuzzleData["type"]>(type: T): Extract<PuzzleData, { type: T }> | null {
  const shown = useContext(NoClockAnswerContext);
  return shown?.type === type ? (shown as Extract<PuzzleData, { type: T }>) : null;
}

/** Whether a game's own reveal is drawn as a no-clock round's answer: the solution first, and the whole of it. */
export function useAnswerAsked(): boolean {
  return useContext(NoClockAnswerContext) !== null;
}
