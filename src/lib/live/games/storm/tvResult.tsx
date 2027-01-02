/** The Storm live's stored match at the results on the room's TV. */
import type { LiveFieldExtra } from "../../field/round";
import type { TvResult } from "../../match/tvGames";
import { stormMatchOf, stormWhy } from "./match";
import { Story } from "./Story";

export function tvResult(seed: number, live: LiveFieldExtra, record: string, [won, lost]: readonly [string, string]): TvResult {
  const match = stormMatchOf(seed, { ...live, seat: live.winner ?? 0 }, record);
  return {
    points: `${match.final[0]}–${match.final[1]}`,
    key: `The three storms, ${won} above and ${lost} below`,
    story: <Story match={match} width={425} height={115} pad={5} />,
    // From the winner's end the line says "you" only of somebody who left (match.ts).
    why: match.left === "them" ? `${lost} was gone for ten seconds` : match.left ? "Both players had gone" : stormWhy(match, lost).replace(/\.$/, ""),
  };
}
