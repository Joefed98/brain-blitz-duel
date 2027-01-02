/** Every game a room can race live, one line each (docs/live/races.md). The Worker carries these; it has no switch of its own. */
import { raceGame, type RaceField } from "./field";
import type { CrowdGame } from "../../crowd/game";
import type { RaceSolo } from "./solo";
import { downhillLive } from "./solos/downhill";
import { hoverLive } from "./solos/hover";
import { orbitLive } from "./solos/orbit";
import { racingLive } from "./solos/racing";
import { ricochetLive } from "./solos/ricochet";
import { slipstreamLive } from "./solos/slipstream";
import { swerveLive } from "./solos/swerve";
import { vertigoLive } from "./solos/vertigo";

export const RACES = [hoverLive, downhillLive, vertigoLive, swerveLive, slipstreamLive, racingLive, ricochetLive, orbitLive] as unknown as readonly RaceSolo[];
export const RACE_GAMES: readonly CrowdGame<RaceField>[] = RACES.map(raceGame);

export const raceSoloFor = (id: string, rev: number): RaceSolo | null => RACES.find((r) => r.id === id && r.rev === rev) ?? null;
export const raceSoloOf = (type: string): RaceSolo | null => RACES.find((r) => r.type === type) ?? null;
/** The one game object of a race, which a phone and a check must share with the Worker's list. */
export const raceGameOf = (solo: RaceSolo): CrowdGame<RaceField> => RACE_GAMES[RACES.indexOf(solo)]!;
