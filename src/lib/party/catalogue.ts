/**
 * The TV party games (docs/live/party-games.md): what each is called, how many it takes, how long it is and whether it is
 * switched on. A party game is a round like any other, out of 200, but it is only ever played live, by a whole room round a TV. So
 * it isn't one of the app's games (registry.ts): nothing lists, practises, ranks or counts it, and its type is its own kind
 * (`PartyType`), which the catalogue answers for (catalogue.ts `puzzleInfo`).
 *
 * Plain paths: the build reads the catalogue too, where "@/" means nothing. Pure, and no game's code.
 */
import { PARTY_OFF_BALANCE_ENABLED, PARTY_RING_OUT_ENABLED, PARTY_STORM_ENABLED, PARTY_JUMP_START_ENABLED } from "../../config/partyGamesConfig";

export interface PartyGameInfo {
  name: string;
  /** One sentence: all a player needs before the first go. */
  line: string;
  /** The live game it is played as (live/crowd/games.ts), its rules' stamp, and its longest match in seconds. */
  live: { id: string; rev: number };
  seconds: number;
  /** The players it takes. */
  seats: readonly [number, number];
  on: boolean;
}
const ALL: readonly [number, number] = [3, 16];

export const PARTY_GAMES = {
  offbalance: { name: "Off Balance", line: "The plate tips to wherever people stand. Stay on.", live: { id: "offbalance", rev: 1 }, seconds: 116, seats: ALL, on: PARTY_OFF_BALANCE_ENABLED },
  ringout: { name: "Ring Out", line: "Hold, let go, and shove them off the edge.", live: { id: "ringout", rev: 1 }, seconds: 98, seats: ALL, on: PARTY_RING_OUT_ENABLED },
  storm: { name: "Join the Storm", line: "Get off the red before the bolt lands on it.", live: { id: "storm", rev: 1 }, seconds: 76, seats: ALL, on: PARTY_STORM_ENABLED },
  jumpstart: { name: "Jump Start", line: "Tap to jump the red arm. Hold to duck the amber one.", live: { id: "jumpstart", rev: 1 }, seconds: 81, seats: ALL, on: PARTY_JUMP_START_ENABLED },
} as const satisfies Record<string, PartyGameInfo>;

/** A party game's id, which is also its rounds' type. Stored: never rename one. */
export type PartyType = keyof typeof PARTY_GAMES;
export const PARTY_TYPES = Object.keys(PARTY_GAMES) as PartyType[];

export const isPartyType = (type: unknown): type is PartyType => typeof type === "string" && Object.prototype.hasOwnProperty.call(PARTY_GAMES, type);
export const partyGame = (type: unknown): PartyGameInfo | null => (isPartyType(type) ? PARTY_GAMES[type] : null);
/** `<id>@<rev>`, as the live lists name it. */
export const partyKey = (type: PartyType): string => `${PARTY_GAMES[type].live.id}@${PARTY_GAMES[type].live.rev}`;
/** The games that are switched on, in the order they are offered. */
export const partyGamesOn = (): PartyType[] => PARTY_TYPES.filter((type) => PARTY_GAMES[type].on);
