/**
 * Try Curl Champ live by hand, and tune it (docs/live/games/curl-champ.md):
 *
 *   bun scripts/live-curlchamp-play.ts                        two phones on the same Wi-Fi, at the address it prints
 *   bun scripts/live-curlchamp-play.ts --ends=1 --stones=5    the same with other numbers; stop it and start again to change
 *
 * Add `?bot=1` to the address for a scripted player, `?lag=80` for a slower line. The numbers' home is
 * src/lib/live/games/curlchamp/tuning.ts: tell the Curl Champ live session which ones to keep.
 */
import { curlChampLiveWith } from "../src/lib/live/games/curlchamp/game";
import { CURL_CHAMP_LIVE_TUNING } from "../src/lib/live/games/curlchamp/tuning";
import { CURL_SKILLS, CurlSimBot } from "./live-curlchamp-bots";
import { playOptions, serveFieldPlay } from "./live-play-server";

const T = CURL_CHAMP_LIVE_TUNING;
const o = playOptions({
  shot: `the shot clock in seconds (now ${T.shotSeconds})`,
  stones: `stones each in an end (now ${T.stones})`,
  ends: `ends in a match (now ${T.ends})`,
  count: `seconds a finished end stays up (now ${T.countSeconds})`,
  opener: `seconds to throw the opening stone (now ${T.openerSeconds})`,
  skill: "the scripted player: 1 casual, 2 club, 3 expert (now 2)",
  decider: "play each match as a decider: a drawn one is thrown off, one more stone each",
});
const within = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, Math.round(value)));
const tuning = {
  ...T,
  shotSeconds: within(o.shot ?? T.shotSeconds, 4, 60),
  stones: within(o.stones ?? T.stones, 1, 8),
  ends: within(o.ends ?? T.ends, 1, 4),
  countSeconds: within(o.count ?? T.countSeconds, 1, 10),
  openerSeconds: within(o.opener ?? T.openerSeconds, 4, 60),
};
const skill = [CURL_SKILLS.casual, CURL_SKILLS.club, CURL_SKILLS.expert][within(o.skill ?? 2, 1, 3) - 1]!;
await serveFieldPlay({
  title: "Curl Champ live prototype", game: curlChampLiveWith(tuning), client: `${import.meta.dir}/live-curlchamp-play.client.ts`,
  bot: (seed) => new CurlSimBot(1, seed, skill, tuning), data: tuning, decider: !!o.decider,
});
console.log(`Playing with: ${tuning.shotSeconds} s a stone, ${tuning.ends} end${tuning.ends > 1 ? "s" : ""} of ${tuning.stones} stones each, ${tuning.openerSeconds} s for the opening stone.`);
