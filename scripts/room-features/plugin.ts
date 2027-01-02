/**
 * A build of joulz.uk with the kind of room, Connect a TV and watching in it, for the rooms the database's door lets in
 * (docs/rooms-tv-jan2.md; Joe, 2 Jan 2027). The repo's switches stay off, and a build that isn't asked gets no plugin at all:
 * `JOULZ_ROOM_FEATURES=kinds,tv,watch` (any of the three) in front of the deploy turns those on as their files go by. Even then
 * src/lib/roomFeatures/door.server.ts decides room by room, and every door starts shut.
 *
 * Its own list, beside scripts/live-hosts/plugin.ts and never part of it. Node only: vite.config.ts and the checks.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));

/** Each word, and the one switch it turns on. */
export const FEATURE_SWITCHES: Readonly<Record<string, { file: string; name: string }>> = {
  kinds: { file: "src/config/partyRoomsConfig.ts", name: "PARTY_ROOMS_ON" },
  tv: { file: "src/config/tvPairingConfig.ts", name: "TV_PAIRING_ENABLED" },
  watch: { file: "src/config/watchingConfig.ts", name: "WATCHING_ENABLED" },
};

/** The words asked for. Throws at one that isn't there, so a slip never ships a build with less, or more, than was meant. */
export function featureWords(asked: string | undefined): string[] {
  const words = (asked ?? "").split(",").map((w) => w.trim()).filter(Boolean);
  for (const word of words) if (!Object.hasOwn(FEATURE_SWITCHES, word)) throw new Error(`JOULZ_ROOM_FEATURES: there is no "${word}". Say any of ${Object.keys(FEATURE_SWITCHES).join(", ")}.`);
  return [...new Set(words)];
}

/** `text` with the switch `name` on. Throws when the line isn't there, so no half-made build goes out. */
export function switchOn(name: string, file: string, text: string): string {
  const line = new RegExp(`^export const ${name}: boolean = (?:false|true);$`, "m");
  if (!line.test(text)) throw new Error(`The switch ${name} isn't in ${file} as expected (scripts/room-features/plugin.ts).`);
  return text.replace(line, `export const ${name}: boolean = true;`);
}

interface RoomFeaturesPlugin {
  name: string;
  enforce: "pre";
  configResolved(): void;
  transform(code: string, id: string): { code: string; map: null } | null;
}

export function roomFeaturesPlugin(asked: string | undefined): RoomFeaturesPlugin | false {
  const words = featureWords(asked);
  if (words.length === 0) return false;
  const files = new Map(words.map((word) => [resolve(ROOT, FEATURE_SWITCHES[word]!.file), FEATURE_SWITCHES[word]!]));
  return {
    name: "joulz-room-features",
    enforce: "pre",
    configResolved() {
      for (const [path, { file, name }] of files) switchOn(name, file, readFileSync(path, "utf8"));
      console.log(`[room-features] ${words.join(", ")} in this build, for the rooms the database's door lets in and no others`);
    },
    transform(code, id) {
      const [path = "", query] = id.split("?");
      const at = files.get(path);
      return at && !query ? { code: switchOn(at.name, at.file, code), map: null } : null;
    },
  };
}
