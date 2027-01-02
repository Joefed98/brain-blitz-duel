/** A seat's stored grade for a whole-room match (docs/live/versus/room.md): the record is its answer, the score its own points' and place's (`partyScore`). Pure. */
import type { Graded } from "@/lib/duel/resultShape";
import type { PuzzleData } from "@/lib/duel/types";
import { encodeCrowdRecord, type CrowdGame, type CrowdRecord, type CrowdResult } from "../../crowd/game";
import { partyScore, type PartyState, type PartyTuning } from "./party";

export function partyGrade<C>(game: CrowdGame<PartyState<C>> & { tuning: PartyTuning }, { record, result: { points, places, seats } }: { record: CrowdRecord; result: CrowdResult }, seat: number): Graded {
  return {
    answer: encodeCrowdRecord(record),
    isCorrect: places[seat] === 1,
    score: partyScore(points, seats, seat, game.tuning.par),
    reactionAvgMs: null,
    correctCount: points[seat] ?? 0,
    errors: null,
    extra: {},
    // Everybody played the same clock, so time never separates them.
    storedMs: 0,
  };
}
/** The live server starts from the dealt puzzle's own seed (deal.server.ts `withLiveSeed`); nothing else of the puzzle is in the match. */
export const partyDeal = (type: PuzzleData["type"]) => (puzzle: PuzzleData): { seed: number; deal: number[] } | null => {
  const { seed } = puzzle as { seed?: unknown };
  return puzzle.type === type && typeof seed === "number" ? { seed, deal: [] } : null;
};
