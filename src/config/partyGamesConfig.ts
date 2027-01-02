/**
 * The TV party games' own switches, one a game (2 Jan 2027; docs/live/party-games.md). All false: no room is dealt one, and nothing
 * of them is loaded. A game needs its own switch, LIVE_CROWD_ENABLED, PARTY_ROOMS_ON and the live server's own LIVE_CROWD, and
 * even then only rooms whose host is on the door's list get one (live/match/door.server.ts). Joe's to turn on.
 */
export const PARTY_OFF_BALANCE_ENABLED: boolean = false;
export const PARTY_RING_OUT_ENABLED: boolean = false;
export const PARTY_STORM_ENABLED: boolean = false;
export const PARTY_JUMP_START_ENABLED: boolean = false;
export const PARTY_LAST_FLOOR_ENABLED: boolean = false;
export const PARTY_HOT_POTATO_ENABLED: boolean = false;
export const PARTY_BRINK_ENABLED: boolean = false;
export const PARTY_GOLD_GRAB_ENABLED: boolean = false;
export const PARTY_DEAD_STILL_ENABLED: boolean = false;
export const PARTY_DEFLECT_ENABLED: boolean = false;
export const PARTY_BLAST_MAZE_ENABLED: boolean = false;
export const PARTY_SPITFIRE_ENABLED: boolean = false;
export const PARTY_GOING_UP_ENABLED: boolean = false;
