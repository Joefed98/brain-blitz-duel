/** The main app's side of each game in games.ts: what the ticket carries of the dealt puzzle, and what a seat's play is worth. */
import { gradeAnswer } from "@/lib/duel/gradeAnswer.server";
import type { Graded } from "@/lib/duel/resultShape";
import { isSprintPuzzle } from "@/lib/duel/sprint";
import type { PuzzleData } from "@/lib/duel/types";
import { sprintAnswer, sprintDeal, sprintLiveGame } from "../games/sprint/race";
import type { AnyCrowdGame, CrowdRecord, CrowdResult } from "./game";
import { ownPuzzle } from "./round";

export interface CrowdAppGame {
  game: AnyCrowdGame;
  /** The dealt round as whole numbers and its seed; null when the puzzle isn't one this game can play. */
  deal(puzzle: PuzzleData): { seed: number; deal: number[] } | null;
  /** One seat's stored grade. */
  grade(puzzle: PuzzleData, replay: { record: CrowdRecord; result: CrowdResult }, seat: number): Graded;
}

/** Hundred Metres: each runner's log is an ordinary answer to the puzzle and is graded as one, so its reveal and replay are the usual ones. */
const SPRINT: CrowdAppGame = {
  game: sprintLiveGame as unknown as AnyCrowdGame,
  // The race has no chance in it, so the seed only has to be the same for everybody.
  deal: (puzzle) => (isSprintPuzzle(puzzle) && puzzle.sprintRev === 2 ? { seed: 0, deal: sprintDeal(puzzle) } : null),
  // The replay of the log says when they finished, so there is no time left to pass on.
  grade: (puzzle, { record }, seat) => gradeAnswer(ownPuzzle(puzzle), sprintAnswer(record.logs[seat]!), 0),
};

const GAMES: readonly CrowdAppGame[] = [SPRINT];

export type CrowdAppLookup = (id: string, rev: number) => CrowdAppGame | null;
export const crowdAppGameFor: CrowdAppLookup = (id, rev) => GAMES.find(({ game }) => game.id === id && game.rev === rev) ?? null;
