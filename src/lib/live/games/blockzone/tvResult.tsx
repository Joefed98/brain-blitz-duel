/** Live Blockzone's stored match at the results on the room's TV: the rows each sent. */
import type { LiveFieldExtra } from "../../field/round";
import type { TvResult } from "../../match/tvGames";
import { RowsSent } from "./RowsSent";
import { tradeMatchOf, tradeWhy } from "./tradeMatch";

export function tvResult(seed: number, live: LiveFieldExtra, record: string, [won, lost]: readonly [string, string]): TvResult {
  const match = tradeMatchOf(seed, { ...live, seat: live.winner ?? 0 }, record);
  return {
    points: `${match.final[0]}–${match.final[1]}`,
    key: `Rows sent, ${won} above and ${lost} below`,
    story: <RowsSent match={match} width={425} height={115} pad={5} />,
    // On a shared screen "your" is the winner's name.
    why: match.left === "them" ? `${lost} was gone for ten seconds` : match.left ? "Both players had gone" : tradeWhy(match, lost).replace(/\.$/, "").replace(/\b[Yy]our\b/, `${won}’s`),
  };
}
