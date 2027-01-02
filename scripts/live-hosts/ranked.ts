/**
 * A build of joulz.uk with live rounds in Ranked too, for the accounts let in and no others (docs/rated/live-ranked.md). The same
 * way as plugin.ts beside it: the repo's switch stays off, and only `JOULZ_LIVE_RANKED=1` in front of a deploy turns it on as
 * the file goes by. It needs `JOULZ_LIVE_HOSTS=1` as well, which brings the live games themselves, and says so without it.
 *
 * Node only: imported by vite.config.ts and the checks, never by the app.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const RANKED_SWITCH_FILE = "src/config/liveRankedConfig.ts";
const PATH = resolve(fileURLToPath(new URL("../../", import.meta.url)), RANKED_SWITCH_FILE);
const LINE = /^export const LIVE_RANKED_ENABLED: boolean = (?:false|true);$/m;

/** The file's text with its switch on. Throws when the line isn't there, so no half-made build goes out. */
export function rankedSource(text: string): string {
  if (!LINE.test(text)) throw new Error(`Live Ranked can't be built in: the switch LIVE_RANKED_ENABLED isn't in ${RANKED_SWITCH_FILE} as expected (scripts/live-hosts/ranked.ts).`);
  return text.replace(LINE, "export const LIVE_RANKED_ENABLED: boolean = true;");
}

interface LiveRankedPlugin {
  name: string;
  enforce: "pre";
  configResolved(): void;
  transform(code: string, id: string): { code: string; map: null } | null;
}

/** `hosts`: this build has the live games in it (JOULZ_LIVE_HOSTS=1). */
export function liveRankedPlugin(on: boolean, hosts: boolean): LiveRankedPlugin | false {
  if (!on) return false;
  if (!hosts) throw new Error("JOULZ_LIVE_RANKED=1 needs JOULZ_LIVE_HOSTS=1 in front of it too: without it there is no live game to play.");
  return {
    name: "joulz-live-ranked",
    enforce: "pre",
    configResolved() {
      rankedSource(readFileSync(PATH, "utf8"));
      console.log("[live-ranked] live rounds in Ranked are in this build, for the accounts let in and no others");
    },
    transform: (code, id) => (id === PATH ? { code: rankedSource(code), map: null } : null),
  };
}
