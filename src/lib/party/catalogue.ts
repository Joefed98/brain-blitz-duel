/**
 * The TV party games (docs/live/party-games.md): what each is called, how many it takes, how long it is and whether it is
 * switched on. A party game is a round like any other, out of 200, but it is only ever played live, by a whole room round a TV. So
 * it isn't one of the app's games (registry.ts): nothing lists, practises, ranks or counts it, and its type is its own kind
 * (`PartyType`), which the catalogue answers for (catalogue.ts `puzzleInfo`).
 *
 * Plain paths: the build reads the catalogue too, where "@/" means nothing. Pure, and no game's code.
 */
import { PARTY_BLAST_MAZE_ENABLED } from "../../config/partyBlastMazeConfig";
import { PARTY_BLUFF_ENABLED } from "../../config/partyBluffConfig";
import { PARTY_BRINK_ENABLED } from "../../config/partyBrinkConfig";
import { PARTY_DEAD_STILL_ENABLED } from "../../config/partyDeadStillConfig";
import { PARTY_DECOYS_ENABLED } from "../../config/partyDecoysConfig";
import { PARTY_DEFLECT_ENABLED } from "../../config/partyDeflectConfig";
import { PARTY_GOING_UP_ENABLED } from "../../config/partyGoingUpConfig";
import { PARTY_GOLD_GRAB_ENABLED } from "../../config/partyGoldGrabConfig";
import { PARTY_HOT_POTATO_ENABLED } from "../../config/partyHotPotatoConfig";
import { PARTY_JUMP_START_ENABLED } from "../../config/partyJumpStartConfig";
import { PARTY_LAST_FLOOR_ENABLED } from "../../config/partyLastFloorConfig";
import { PARTY_OFF_BALANCE_ENABLED } from "../../config/partyOffBalanceConfig";
import { PARTY_RING_OUT_ENABLED } from "../../config/partyRingOutConfig";
import { PARTY_SPITFIRE_ENABLED } from "../../config/partySpitfireConfig";
import { PARTY_STORM_ENABLED } from "../../config/partyStormConfig";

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
  joinstorm: { name: "Join the Storm", line: "Get off the red before the bolt lands on it.", live: { id: "joinstorm", rev: 1 }, seconds: 76, seats: ALL, on: PARTY_STORM_ENABLED },
  jumpstart: { name: "Jump Start", line: "Tap to jump the red arm. Hold to duck the amber one.", live: { id: "jumpstart", rev: 1 }, seconds: 81, seats: ALL, on: PARTY_JUMP_START_ENABLED },
  lastfloor: { name: "Last Floor", line: "Every stone you step off sinks. Be the last one dry.", live: { id: "lastfloor", rev: 1 }, seconds: 88, seats: ALL, on: PARTY_LAST_FLOOR_ENABLED },
  hotpotato: { name: "Hot Potato", line: "Throw the core to somebody else before it goes off.", live: { id: "hotpotato", rev: 1 }, seconds: 81, seats: ALL, on: PARTY_HOT_POTATO_ENABLED },
  brink: { name: "Brink", line: "Slide, and stop as near the edge as you dare.", live: { id: "brink", rev: 1 }, seconds: 68, seats: ALL, on: PARTY_BRINK_ENABLED },
  goldgrab: { name: "Gold Grab", line: "Grab the gold and get out before the doors shut.", live: { id: "goldgrab", rev: 1 }, seconds: 74, seats: ALL, on: PARTY_GOLD_GRAB_ENABLED },
  deadstill: { name: "Dead Still", line: "Hold to run for the diamond. Freeze in the light.", live: { id: "deadstill", rev: 1 }, seconds: 88, seats: ALL, on: PARTY_DEAD_STILL_ENABLED },
  deflect: { name: "Deflect", line: "Slide your shield and send the ball back at somebody.", live: { id: "deflect", rev: 1 }, seconds: 83, seats: ALL, on: PARTY_DEFLECT_ENABLED },
  blastmaze: { name: "Blast Maze", line: "Drop a bomb and get round the corner.", live: { id: "blastmaze", rev: 1 }, seconds: 93, seats: ALL, on: PARTY_BLAST_MAZE_ENABLED },
  spitfire: { name: "Spitfire", line: "Get behind a rival and lift your thumb to fire.", live: { id: "spitfire", rev: 1 }, seconds: 85, seats: ALL, on: PARTY_SPITFIRE_ENABLED },
  goingup: { name: "Going Up", line: "Four lifts. The emptiest climbs highest.", live: { id: "goingup", rev: 1 }, seconds: 94, seats: ALL, on: PARTY_GOING_UP_ENABLED },
  bluff: { name: "Bluff", line: "Say how many dice there are. Raise it, or call the lie.", live: { id: "bluff", rev: 1 }, seconds: 155, seats: ALL, on: PARTY_BLUFF_ENABLED },
  decoys: { name: "Decoys", line: "Everyone looks the same. Touch five lamps before anyone spots you.", live: { id: "decoys", rev: 1 }, seconds: 147, seats: ALL, on: PARTY_DECOYS_ENABLED },
} as const satisfies Record<string, PartyGameInfo>;

/** A party game's id, which is also its rounds' type. Stored: never rename one, and never one an ordinary game has or had (party-round-check). */
export type PartyType = keyof typeof PARTY_GAMES;
export const PARTY_TYPES = Object.keys(PARTY_GAMES) as PartyType[];

export const isPartyType = (type: unknown): type is PartyType => typeof type === "string" && Object.prototype.hasOwnProperty.call(PARTY_GAMES, type);
export const partyGame = (type: unknown): PartyGameInfo | null => (isPartyType(type) ? PARTY_GAMES[type] : null);
/** `<id>@<rev>`, as the live lists name it. */
export const partyKey = (type: PartyType): string => `${PARTY_GAMES[type].live.id}@${PARTY_GAMES[type].live.rev}`;
/** The games that are switched on, in the order they are offered. */
export const partyGamesOn = (): PartyType[] => PARTY_TYPES.filter((type) => PARTY_GAMES[type].on);
