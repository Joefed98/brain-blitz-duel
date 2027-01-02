/** Live Curl Champ's stored match at the results on the room's TV. */
import type { LiveFieldExtra } from "../../field/round";
import type { TvResult } from "../../match/tvGames";
import { curlMatchOf, curlWhy } from "./match";
import { Story } from "./Story";

export function tvResult(seed: number, live: LiveFieldExtra, record: string, [won, lost]: readonly [string, string]): TvResult {
  const match = curlMatchOf(seed, { ...live, seat: live.winner ?? 0 }, record);
  return {
    points: `${match.final[0]}–${match.final[1]}`,
    key: `Every stone, ${won} above and ${lost} below`,
    story: <Story match={match} width={425} height={115} pad={10} />,
    // The line on how it was won is the winner's own (match.ts), so "your" becomes their name on a shared screen.
    why: match.left === "them" ? `${lost} was gone for ten seconds` : match.left ? "Both players had gone" : curlWhy(match, lost).replace(/\bYour\b/, `${won}’s`).replace(/\.$/, ""),
  };
}
