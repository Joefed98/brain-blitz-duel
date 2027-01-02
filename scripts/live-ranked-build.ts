/**
 * The app as `JOULZ_LIVE_HOSTS=1 JOULZ_LIVE_RANKED=1` builds it, for a check that runs the server's code itself: the same words
 * changed in the same files by the same code (live-hosts/), as they are loaded. Import this before anything of the app's.
 */
import { resolve } from "node:path";
import { HOSTS_SWITCHES, hostsSource } from "./live-hosts/plugin";
import { RANKED_SWITCH_FILE, rankedSource } from "./live-hosts/ranked";

export const RankedSwitches: readonly string[] = [...Object.keys(HOSTS_SWITCHES), RANKED_SWITCH_FILE];
Bun.plugin({
  name: "live-ranked-build",
  setup(build) {
    for (const file of RankedSwitches)
      build.onLoad({ filter: new RegExp(`${file.replace(/[.]/g, "\\.")}$`) }, async ({ path }) => {
        const text = await Bun.file(path).text();
        return { contents: path === resolve(RANKED_SWITCH_FILE) ? rankedSource(text) : hostsSource(file, text), loader: "ts" };
      });
  },
});
