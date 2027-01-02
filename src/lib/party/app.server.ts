/** The main app's side of every party game (live/crowd/games.server.ts): its seed from the dealt puzzle, and what a seat's play is worth. */
import type { Graded } from "@/lib/duel/resultShape";
import type { CrowdAppGame } from "@/lib/live/crowd/games.server";
import type { AnyCrowdGame } from "@/lib/live/crowd/game";
import type { AnyPartySim, PartyPart } from "@/lib/live/games/party/kit";
import { PARTY_SIMS } from "@/lib/live/games/party/sims";
import { PARTY_GAMES } from "./catalogue";
import { partyPuzzleOf } from "./rounds";

/** A party round's stored answer: that there was one. */
const PARTY_ANSWER = "party";
/** `extra.party` on a stored result: what the score is made of, as the result lists it. */
export interface PartyExtra {
  parts: PartyPart[];
}
const appGame = (game: AnyPartySim): CrowdAppGame => ({
  game: game as unknown as AnyCrowdGame,
  deal: (puzzle) => {
    const p = partyPuzzleOf(puzzle);
    return p && PARTY_GAMES[p.type].live.id === game.id ? { seed: p.seed, deal: [] } : null;
  },
  // Everybody was on one field, so one player's inputs say nothing alone: the room's whole record is kept once, with the
  // match (live_attempts), and each player's row has the score it replayed to and no answer of its own.
  grade: (_puzzle, { result, state }, seat): Graded => {
    const parts = game.parts(state as Parameters<AnyPartySim["parts"]>[0], seat).filter((p) => p.most > 0);
    const score = result.points[seat]!;
    return { answer: PARTY_ANSWER, isCorrect: score > 0, score, reactionAvgMs: null, correctCount: null, errors: null, extra: { party: { parts } satisfies PartyExtra }, storedMs: 0 };
  },
});
export const PARTY_APP_GAMES: readonly CrowdAppGame[] = PARTY_SIMS.map(appGame);
