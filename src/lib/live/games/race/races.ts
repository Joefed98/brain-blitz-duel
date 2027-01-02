/** Every game a room can race live, one line each, and a game's older stamps before its newest (docs/live/races.md). The Worker carries these; it has no switch of its own. */
import { raceGame, type RaceField } from "./field";
import type { CrowdGame } from "../../crowd/game";
import type { PuzzleData } from "@/lib/duel/types";
import type { RaceSolo } from "./solo";
import { orbitLive } from "./orbit";
import { downhillLive, hoverLive, racingLive, ricochetLive, slipstreamLive, swerveLive, swerveLive1, vertigoLive } from "./solos";

export const RACES = [hoverLive, downhillLive, vertigoLive, swerveLive1, swerveLive, slipstreamLive, racingLive, ricochetLive, orbitLive] as unknown as readonly RaceSolo[];
export const RACE_GAMES: readonly CrowdGame<RaceField>[] = RACES.map(raceGame);

export const raceSoloFor = (id: string, rev: number): RaceSolo | null => RACES.find((r) => r.id === id && r.rev === rev) ?? null;
/** The race a dealt puzzle is, by its own stamp. */
export const raceSoloOf = (puzzle: PuzzleData): RaceSolo | null => RACES.find((r) => r.type === puzzle.type && r.deal(puzzle)) ?? null;
/** The one game object of a race, which a phone and a check must share with the Worker's list. */
export const raceGameOf = (solo: RaceSolo): CrowdGame<RaceField> => RACE_GAMES[RACES.indexOf(solo)]!;
