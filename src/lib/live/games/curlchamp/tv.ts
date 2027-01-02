/** Live Curl Champ on the room's TV: the line under the ice, from the match itself. Pure. */
import type { CurlChampLiveState } from "./game";
import { winsWith } from "./hud";
import { countedOf } from "./look";
import { CURL_CHAMP_LIVE_TUNING_V2 as T } from "./tuning";

const NTH = ["first", "second", "third"];
const points = (n: number): string => (n === 1 ? "one" : n === 2 ? "two" : "three");

export function curlTvLine(s: CurlChampLiveState, names: readonly [string, string]): string {
  const { opener: o, play: { table, turn } } = s;
  if (!s.openedAt) {
    if (o.winner === null) return o.retakes ? "Level, so they throw again" : "One stone each: the nearest picks the order";
    return o.first === null ? `${names[o.winner]} is nearer and picks the order` : `${names[o.first]} throws first`;
  }
  const counted = countedOf(s);
  if (counted?.what === "end") {
    const who = counted.gain[0] ? 0 : counted.gain[1] ? 1 : null;
    return who === null ? "Nobody scores" : `${names[who]} scores ${points(counted.gain[who])}`;
  }
  if (counted?.what === "first") return table.mark ? `${names[turn]} has to get nearer than that` : `${names[1 - turn]}’s stone is out of play`;
  if (counted) return counted.near === null ? "Level again" : `${names[counted.near]}’s stone is nearer`;
  if (table.extras) return `Level: ${names[turn]}’s extra stone, and the nearest wins`;
  const need = winsWith(table, turn);
  if (need !== null) return `${names[turn]}’s last stone can win the match`;
  if (table.call?.what === "timeout" && s.play.tick - s.play.since < 150) return `${names[table.call.seat]} ran out of time`;
  return `${names[turn]}’s ${NTH[T.stones - table.left[turn]!] ?? "last"} stone`;
}
