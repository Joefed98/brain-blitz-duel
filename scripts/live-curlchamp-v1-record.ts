/**
 * Records three whole live Curl Champ matches under rev 1 (curlchamp@1), played by scripted players, with how each ended:
 * scripts/fixtures/live-curlchamp-v1.json, which live-curlchamp-v2-check replays through the registered rev 1. Written once,
 * before rev 2 existed. It refuses to write over what is there.
 */
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fieldChecksum } from "../src/lib/live/field/game";
import { curlChampLiveGame } from "../src/lib/live/games/curlchamp/game";
import { CURL_SKILLS, playCurlChamp } from "./live-curlchamp-bots";

const FILE = join(import.meta.dir, "fixtures", "live-curlchamp-v1.json");
if (existsSync(FILE)) throw new Error("the stored rev 1 matches are never written over");
const runs = [];
let extra = false;
for (let seed = 1469639488; runs.length < 3; seed++) {
  const level = (["normal", "hard", "easy"] as const)[runs.length]!;
  const { state, logs } = playCurlChamp(seed, [CURL_SKILLS.casual, CURL_SKILLS.club], level);
  // The last of the three went to extra stones.
  if (runs.length === 2 && !state.play.table.extras) continue;
  extra ||= state.play.table.extras > 0;
  // Every hundredth tick's checksum, so the whole match is the same and not only its end.
  let s = curlChampLiveGame.init(seed, { level, decider: false });
  const sums: number[] = [];
  const at = logs.map((log) => new Map(log.map((e) => [e.t, e])));
  while (!curlChampLiveGame.isOver(s)) {
    s = curlChampLiveGame.step(s, at.map((m) => m.get(s.tick + 1) ?? null));
    if (s.tick % 100 === 0) sums.push(fieldChecksum(curlChampLiveGame.sums(s)));
  }
  runs.push({ game: "curlchamp", rev: 1, seed, level, logs: logs.map((log) => log.map((e) => [e.t, e.k, e.a, e.b, e.c, e.d])), endTick: s.tick, end: fieldChecksum(curlChampLiveGame.sums(s)), standing: curlChampLiveGame.standing(s), sums });
}
if (!extra) throw new Error("none went to extra stones");
writeFileSync(FILE, `${JSON.stringify({ note: "Three live Curl Champ matches as curlchamp@1 played them (2 Jan 2027).", runs })}\n`);
