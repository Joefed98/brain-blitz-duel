/**
 * A build of joulz.uk with live rounds in it for the rooms on the door's list (docs/live/go-live.md; Joe, 1 Jan 2027). The repo's
 * switches stay off, and a build that isn't asked gets no plugin at all: only `JOULZ_LIVE_HOSTS=1` in front of the deploy turns
 * these on as the files go by. Even then the database's door decides room by room (src/lib/live/match/door.server.ts), and it starts shut.
 *
 * Node only: imported by vite.config.ts and the checks, never by the app.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

/** What such a build has on, by the file each is in. Nothing else: no show channel. Hundred Metres for a whole room has no screen of its own yet, so it stays the ordinary race. */
export const HOSTS_SWITCHES: Readonly<Record<string, string>> = {
  "src/config/liveFieldConfig.ts": "LIVE_FIELD_ENABLED",
  "src/config/liveRallyConfig.ts": "LIVE_RALLY_ENABLED",
  "src/config/livePuckRushConfig.ts": "LIVE_PUCK_RUSH_ENABLED",
  "src/config/liveCueBallConfig.ts": "LIVE_CUE_BALL_ENABLED",
  "src/config/liveCurlChampConfig.ts": "LIVE_CURL_CHAMP_ENABLED",
  "src/lib/live/games/blockzone/switch.ts": "BLOCKZONE_LIVE_ENABLED",
  "src/config/liveStormConfig.ts": "LIVE_STORM_ENABLED",
  "src/config/liveDivideConfig.ts": "LIVE_DIVIDE_ENABLED",
  "src/config/liveCircuitConfig.ts": "LIVE_CIRCUIT_ENABLED",
  "src/config/liveCommonConfig.ts": "LIVE_COMMON_ENABLED",
  "src/config/liveTrioConfig.ts": "LIVE_TRIO_ENABLED",
  "src/config/liveThiefConfig.ts": "LIVE_THIEF_ENABLED",
  "src/config/liveRoomConfig.ts": "LIVE_CROWD_ENABLED",
  "src/config/liveCommonRoomConfig.ts": "LIVE_COMMON_ROOM_ENABLED",
  "src/config/liveTrioRoomConfig.ts": "LIVE_TRIO_ROOM_ENABLED",
  "src/config/partyBlastMazeConfig.ts": "PARTY_BLAST_MAZE_ENABLED",
  "src/config/partyBrinkConfig.ts": "PARTY_BRINK_ENABLED",
  "src/config/partyDeadStillConfig.ts": "PARTY_DEAD_STILL_ENABLED",
  "src/config/partyDeflectConfig.ts": "PARTY_DEFLECT_ENABLED",
  "src/config/partyGoingUpConfig.ts": "PARTY_GOING_UP_ENABLED",
  "src/config/partyBluffConfig.ts": "PARTY_BLUFF_ENABLED",
  "src/config/partyDecoysConfig.ts": "PARTY_DECOYS_ENABLED",
  "src/config/partyGoldGrabConfig.ts": "PARTY_GOLD_GRAB_ENABLED",
  "src/config/partyHotPotatoConfig.ts": "PARTY_HOT_POTATO_ENABLED",
  "src/config/partyJumpStartConfig.ts": "PARTY_JUMP_START_ENABLED",
  "src/config/partyLastFloorConfig.ts": "PARTY_LAST_FLOOR_ENABLED",
  "src/config/partyOffBalanceConfig.ts": "PARTY_OFF_BALANCE_ENABLED",
  "src/config/partyRingOutConfig.ts": "PARTY_RING_OUT_ENABLED",
  "src/config/partySpitfireConfig.ts": "PARTY_SPITFIRE_ENABLED",
  "src/config/partyStormConfig.ts": "PARTY_STORM_ENABLED",
};

/** `file`'s text with its switch on. Throws when the line isn't there, so no half-made build goes out. */
export function hostsSource(file: string, text: string): string {
  const name = HOSTS_SWITCHES[file];
  if (!name) return text;
  const line = new RegExp(`^export const ${name}: boolean = (?:false|true);$`, "m");
  if (!line.test(text)) throw new Error(`Live rounds can't be built in: the switch ${name} isn't in ${file} as expected (scripts/live-hosts/plugin.ts).`);
  return text.replace(line, `export const ${name}: boolean = true;`);
}

interface LiveHostsPlugin {
  name: string;
  enforce: "pre";
  configResolved(): void;
  transform(code: string, id: string): { code: string; map: null } | null;
}

export function liveHostsPlugin(on: boolean): LiveHostsPlugin | false {
  if (!on) return false;
  const files = new Map(Object.keys(HOSTS_SWITCHES).map((file) => [resolve(ROOT, file), file]));
  return {
    name: "joulz-live-hosts",
    enforce: "pre",
    configResolved() {
      for (const [path, file] of files) hostsSource(file, readFileSync(path, "utf8"));
      console.log(`[live-hosts] live rounds are in this build, for the rooms the database's door lets in and no others (${Object.values(HOSTS_SWITCHES).join(", ")})`);
    },
    transform(code, id) {
      const [path = "", query] = id.split("?");
      const file = files.get(path);
      return file && !query ? { code: hostsSource(file, code), map: null } : null;
    },
  };
}
