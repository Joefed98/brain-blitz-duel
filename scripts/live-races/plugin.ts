/**
 * A build of joulz.uk with live races in it (docs/live/races.md), for the rooms on the door's list: `JOULZ_LIVE_RACES=hover,orbit`
 * in front of the deploy, or `all`. The repo's switches stay off, a build that isn't asked gets no plugin at all, and a name it
 * doesn't know stops the build. It goes with `JOULZ_LIVE_HOSTS=1` or without it: live Rally is that one's own (scripts/live-hosts).
 *
 * Node only: imported by vite.config.ts and the checks, never by the app.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const ROOM = "src/config/liveRoomConfig.ts";
const RACES_FILE = "src/config/liveRacesConfig.ts";

/** Each race as it is asked for, and its switch. */
export const RACE_SWITCHES: Readonly<Record<string, string>> = {
  hover: "LIVE_RACE_HOVER_ENABLED",
  downhill: "LIVE_RACE_DOWNHILL_ENABLED",
  vertigo: "LIVE_RACE_VERTIGO_ENABLED",
  swerve: "LIVE_RACE_SWERVE_ENABLED",
  slipstream: "LIVE_RACE_SLIPSTREAM_ENABLED",
  apex: "LIVE_RACE_APEX_ENABLED",
  moonclimb: "LIVE_RACE_MOON_ENABLED",
  orbit: "LIVE_RACE_ORBIT_ENABLED",
};

/** What was asked for, or null for nothing. Throws on a name it doesn't know. */
export function racesAsked(text: string | undefined): string[] | null {
  const names = (text ?? "").split(",").map((n) => n.trim().toLowerCase()).filter(Boolean);
  if (!names.length) return null;
  if (names.length === 1 && names[0] === "all") return Object.keys(RACE_SWITCHES);
  const odd = names.filter((n) => !(n in RACE_SWITCHES));
  if (odd.length) throw new Error(`JOULZ_LIVE_RACES: no race called ${odd.join(", ")}. There are: ${Object.keys(RACE_SWITCHES).join(", ")}.`);
  return [...new Set(names)];
}

/** `file`'s text with the switches of `races` on. Throws when a line isn't there, so no half-made build goes out. */
export function racesSource(file: string, text: string, races: readonly string[]): string {
  const names = file === ROOM ? ["LIVE_CROWD_ENABLED"] : file === RACES_FILE ? races.map((r) => RACE_SWITCHES[r]!) : [];
  let out = text;
  for (const name of names) {
    const line = new RegExp(`^export const ${name}: boolean = (?:false|true);$`, "m");
    if (!line.test(out)) throw new Error(`Live races can't be built in: the switch ${name} isn't in ${file} as expected (scripts/live-races/plugin.ts).`);
    out = out.replace(line, `export const ${name}: boolean = true;`);
  }
  return out;
}

interface LiveRacesPlugin {
  name: string;
  enforce: "pre";
  configResolved(): void;
  transform(code: string, id: string): { code: string; map: null } | null;
}

export function liveRacesPlugin(asked: string | undefined): LiveRacesPlugin | false {
  const races = racesAsked(asked);
  if (!races) return false;
  const files = new Map([ROOM, RACES_FILE].map((file) => [resolve(ROOT, file), file]));
  return {
    name: "joulz-live-races",
    enforce: "pre",
    configResolved() {
      for (const [path, file] of files) racesSource(file, readFileSync(path, "utf8"), races);
      console.log(`[live-races] live races in this build: ${races.join(", ")}, for the rooms the database's door lets in and no others`);
    },
    transform(code, id) {
      const [path = "", query] = id.split("?");
      const file = files.get(path);
      return file && !query ? { code: racesSource(file, code, races), map: null } : null;
    },
  };
}
