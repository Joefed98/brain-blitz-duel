/**
 * The test address (30 Dec 2026; docs/test-address.md): a second, private copy of the app that any branch can be deployed to,
 * with its own Workers and its own database. Read by vite.config.ts's plugin, the test door (workers/test-door/) and
 * scripts/deploy-test.sh's helper. Kept out of src/: it names the live switches, and nothing in the app may (live-*-check).
 */
export const TEST_URL = "https://test.joulz.uk";

/** Its Workers. Neither may ever be the real ones (`joulz`, `joulz-live`): scripts/test-address-check.ts. */
export const TEST_WORKER = "joulz-test";
export const TEST_LIVE_WORKER = "joulz-live-test";

/**
 * The switches the test address has on whatever the branch says, by the file each is in. Everything else is as the branch has it.
 * Party rooms (PARTY_ROOMS_ON) are left out: they have no screen yet, so the switch would show nothing.
 */
export const TEST_SWITCHES: Readonly<Record<string, readonly string[]>> = {
  "src/config/liveFieldConfig.ts": ["LIVE_FIELD_ENABLED"],
  "src/config/liveRoomConfig.ts": ["LIVE_CROWD_ENABLED", "SHOW_CHANNEL_ENABLED"],
  // Live Rally in friendly rooms of two (Joe, 30 Dec 2026).
  "src/config/liveRallyConfig.ts": ["LIVE_RALLY_ENABLED"],
  "src/config/livePuckRushConfig.ts": ["LIVE_PUCK_RUSH_ENABLED"],
  "src/config/liveDivideConfig.ts": ["LIVE_DIVIDE_ENABLED"],
  "src/config/liveCircuitConfig.ts": ["LIVE_CIRCUIT_ENABLED"],
  "src/config/liveCommonConfig.ts": ["LIVE_COMMON_ENABLED"],
  "src/config/liveTrioConfig.ts": ["LIVE_TRIO_ENABLED"],
  "src/config/liveThiefConfig.ts": ["LIVE_THIEF_ENABLED"],
  "src/config/liveCommonRoomConfig.ts": ["LIVE_COMMON_ROOM_ENABLED"],
  "src/config/liveTrioRoomConfig.ts": ["LIVE_TRIO_ROOM_ENABLED"],
  "src/lib/live/games/blockzone/switch.ts": ["BLOCKZONE_LIVE_ENABLED"],
  // Meteor's drum: a Flat / Drum switch on its intro, so Joe can play both and choose (31 Dec 2026).
  "src/config/meteorDrumConfig.ts": ["METEOR_DRUM_ENABLED"],
  // Ranked, for guests too, so two phones can play it without accounts.
  "src/config/ratedConfig.ts": ["RATED_PLAY_FOR_EVERYONE"],
  // Live races, all eight (docs/live/races.md).
  "src/config/liveRacesConfig.ts": ["HOVER", "DOWNHILL", "VERTIGO", "SWERVE", "SLIPSTREAM", "APEX", "MOON", "ORBIT"].map((name) => `LIVE_RACE_${name}_ENABLED`),
  // The TV game show (docs/live/tv-show.md), for the rooms the test database's own door lets in.
  "src/config/tvShowConfig.ts": ["TV_SHOW_ENABLED"],
};
