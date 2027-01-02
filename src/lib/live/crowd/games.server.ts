/** The main app's side of each game in games.ts: what the ticket carries of the dealt puzzle, and what a seat's play is worth. */
import { gradeAnswer } from "@/lib/duel/gradeAnswer.server";
import { placeFactFor } from "@/lib/duel/placeFact.server";
import type { Graded } from "@/lib/duel/resultShape";
import { isSprintPuzzle } from "@/lib/duel/sprint";
import type { PuzzleData } from "@/lib/duel/types";
import { RACE_APP } from "../games/race/app.server";
import { commonRoomGame } from "../games/common/room";
import { partyDeal, partyGrade } from "../games/party/grade";
import { PARTY_APP_GAMES } from "@/lib/party/app.server";
import { sprintAnswer, sprintDeal, sprintLiveGame } from "../games/sprint/race";
import { trioRoomGame } from "../games/trio/room";
import type { AnyCrowdGame, CrowdRecord, CrowdResult } from "./game";
import { ownPuzzle } from "./round";

export interface CrowdAppGame {
  game: AnyCrowdGame;
  /** The dealt round as whole numbers and its seed; null when the puzzle isn't one this game can play. */
  deal(puzzle: PuzzleData): { seed: number; deal: number[] } | null;
  /** One seat's stored grade. */
  grade(puzzle: PuzzleData, replay: { record: CrowdRecord; result: CrowdResult; /** How the match stood at its end. */ state: { tick: number } }, seat: number): Graded;
}

/** Hundred Metres: each runner's log is an ordinary answer to the puzzle and is graded as one, so its reveal and replay are the usual ones. */
const SPRINT: CrowdAppGame = {
  game: sprintLiveGame as unknown as AnyCrowdGame,
  // The race has no chance in it, so the seed only has to be the same for everybody.
  deal: (puzzle) => (isSprintPuzzle(puzzle) && puzzle.sprintRev === 2 ? { seed: 0, deal: sprintDeal(puzzle) } : null),
  // The replay of the log says when they finished, so there is no time left to pass on.
  // First across the line wins the round (Joe, 25 Dec 2026): the finish time, a dip's saving in it, is stored as the race's
  // placing fact, which every screen places the round by (lib/duel/placeRule.ts). The scores then follow the order (scores.ts).
  grade: (puzzle, { record }, seat) => {
    const [own, answer] = [ownPuzzle(puzzle), sprintAnswer(record.logs[seat]!)];
    const g = gradeAnswer(own, answer, 0);
    return { ...g, extra: { ...g.extra, placeFact: placeFactFor(own, answer, g) } };
  },
};

/** Common Ground and Trio for a whole room: the record is everybody's answer, as in a match for two. */
const COMMON: CrowdAppGame = { game: commonRoomGame as unknown as AnyCrowdGame, deal: partyDeal("commonground"), grade: (_, replay, seat) => partyGrade(commonRoomGame, replay, seat) };
const TRIO: CrowdAppGame = { game: trioRoomGame as unknown as AnyCrowdGame, deal: partyDeal("trio"), grade: (_, replay, seat) => partyGrade(trioRoomGame, replay, seat) };

const GAMES: readonly CrowdAppGame[] = [SPRINT, ...RACE_APP, COMMON, TRIO, ...PARTY_APP_GAMES];

export type CrowdAppLookup = (id: string, rev: number) => CrowdAppGame | null;
export const crowdAppGameFor: CrowdAppLookup = (id, rev) => GAMES.find(({ game }) => game.id === id && game.rev === rev) ?? null;
