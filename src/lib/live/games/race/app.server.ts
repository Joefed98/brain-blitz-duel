/**
 * The main app's side of every race (docs/live/races.md): what the ticket carries of the dealt puzzle, and what a racer's run is
 * worth. Each run is graded as the ordinary answer it is, on the solo game's own 200, so a live race and an ordinary round
 * sit in one table. The finish, to the thousandth inside its tick, is the round's placing fact: the line decides.
 */
import { gradeAnswer } from "@/lib/duel/gradeAnswer.server";
import type { PuzzleData } from "@/lib/duel/types";
import type { CrowdAppGame } from "../../crowd/games.server";
import type { AnyCrowdGame } from "../../crowd/game";
import { ownPuzzle } from "../../crowd/round";
import { raceAnswer } from "./answers";
import { RACES, raceGameOf } from "./races";

/** `extra.race` on a racer's row: the time at each mark and at the line (ms, 0 short of it). */
export interface RaceExtra {
  splits: number[];
  home: number;
}

export const RACE_APP: readonly CrowdAppGame[] = RACES.map((solo) => ({
  game: raceGameOf(solo) as unknown as AnyCrowdGame,
  deal: (puzzle: PuzzleData) => solo.deal(puzzle),
  grade: (puzzle, { record, result }, seat) => {
    const own = ownPuzzle(puzzle);
    const { answer, lane } = raceAnswer(solo, own, record, seat, result.endTick)!;
    const g = gradeAnswer(own, answer, 0);
    const race: RaceExtra = { splits: lane.splits, home: lane.home };
    return { ...g, extra: { ...g.extra, race, placeFact: { by: "race", at: lane.home || null } } };
  },
}));
