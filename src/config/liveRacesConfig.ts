/**
 * Live races (docs/live/races.md): each game's own switch. Off: no room is dealt that race, whatever else is on, so every round
 * is the ordinary one. A race also needs LIVE_CROWD_ENABLED and the live server's own switch, and even then the database's door
 * decides room by room (live/match/door.server.ts). `JOULZ_LIVE_RACES` turns them on for one build (scripts/live-races/plugin.ts).
 * Joe's to turn on.
 */
export const LIVE_RACE_HOVER_ENABLED: boolean = false;
export const LIVE_RACE_DOWNHILL_ENABLED: boolean = false;
export const LIVE_RACE_VERTIGO_ENABLED: boolean = false;
export const LIVE_RACE_SWERVE_ENABLED: boolean = false;
export const LIVE_RACE_SLIPSTREAM_ENABLED: boolean = false;
export const LIVE_RACE_APEX_ENABLED: boolean = false;
export const LIVE_RACE_MOON_ENABLED: boolean = false;
export const LIVE_RACE_ORBIT_ENABLED: boolean = false;

/** The races this build may deal and play, as `<id>@<rev>`. */
export const LIVE_RACES_ON: readonly string[] = [
  ...(LIVE_RACE_HOVER_ENABLED ? ["hoverlive@1"] : []),
  ...(LIVE_RACE_DOWNHILL_ENABLED ? ["downhilllive@1"] : []),
  ...(LIVE_RACE_VERTIGO_ENABLED ? ["vertigolive@1"] : []),
  ...(LIVE_RACE_SWERVE_ENABLED ? ["swervelive@2"] : []),
  ...(LIVE_RACE_SLIPSTREAM_ENABLED ? ["slipstreamlive@1"] : []),
  ...(LIVE_RACE_APEX_ENABLED ? ["apexlive@1"] : []),
  ...(LIVE_RACE_MOON_ENABLED ? ["moonlive@1"] : []),
  ...(LIVE_RACE_ORBIT_ENABLED ? ["orbitlive@1"] : []),
];
