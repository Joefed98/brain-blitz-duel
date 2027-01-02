/**
 * A build with the TV game show in it, for the rooms on the door's list (docs/live/tv-show.md). The repo's switch stays off,
 * and a build that isn't asked gets no plugin at all: only `JOULZ_TV_SHOW=1` in front of the deploy turns it on. Apart from
 * the live rounds' own flag (scripts/live-hosts/plugin.ts), so either can be deployed without the other.
 *
 * Node only: imported by vite.config.ts and the checks, never by the app.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
export const TV_SHOW_FILE = "src/config/tvShowConfig.ts";

/** The switch's file with it on. Throws when the line isn't there, so no half-made build goes out. */
export function tvShowSource(text: string): string {
  const line = /^export const TV_SHOW_ENABLED: boolean = (?:false|true);$/m;
  if (!line.test(text)) throw new Error(`The TV show can't be built in: its switch isn't in ${TV_SHOW_FILE} as expected (scripts/tv-show/plugin.ts).`);
  return text.replace(line, "export const TV_SHOW_ENABLED: boolean = true;");
}

interface TvShowPlugin {
  name: string;
  enforce: "pre";
  configResolved(): void;
  transform(code: string, id: string): { code: string; map: null } | null;
}

export function tvShowPlugin(on: boolean): TvShowPlugin | false {
  if (!on) return false;
  const path = resolve(ROOT, TV_SHOW_FILE);
  return {
    name: "joulz-tv-show",
    enforce: "pre",
    configResolved() {
      tvShowSource(readFileSync(path, "utf8"));
      console.log("[tv-show] the TV game show is in this build, for the rooms the database's door lets in and no others");
    },
    transform(code, id) {
      return id === path ? { code: tvShowSource(code), map: null } : null;
    },
  };
}
