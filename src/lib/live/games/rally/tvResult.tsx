/** Rally live's stored match at the results on the room's TV. */
import type { LiveFieldExtra } from "../../field/round";
import type { TvResult } from "../../match/tvGames";
import { rallyMatchOf, rallyWhy } from "./match";
import { Story } from "./Story";

export function tvResult(seed: number, live: LiveFieldExtra, record: string, [won, lost]: readonly [string, string]): TvResult {
  const match = rallyMatchOf(seed, { ...live, seat: live.winner ?? 0 }, record);
  return {
    points: `${match.final[0]}–${match.final[1]}`,
    key: `Every point, ${won} above and ${lost} below`,
    story: <Story match={match} width={425} height={115} pad={5} />,
    // The line on how it was won is the winner's own (match.ts), so it says "you" nowhere on a shared screen.
    why: match.left === "them" ? `${lost} was gone for ten seconds` : match.left ? "Both players had gone" : rallyWhy(match, lost).replace(/\.$/, ""),
  };
}
