/** Cue Ball live's stored match at the results on the room's TV. */
import type { LiveFieldExtra } from "../../field/round";
import type { TvResult } from "../../match/tvGames";
import { cueBallMatchOf, cueBallWhy } from "./match";
import { Story } from "./Story";

export function tvResult(seed: number, live: LiveFieldExtra, record: string, [won, lost]: readonly [string, string]): TvResult {
  const match = cueBallMatchOf(seed, { ...live, seat: live.winner ?? 0 }, record);
  return {
    points: `${match.final[0]}–${match.final[1]}`,
    key: `Every shot, ${won} above and ${lost} below`,
    story: <Story match={match} width={425} height={115} pad={9} />,
    why: cueBallWhy(match, lost, won).replace(/\.$/, ""),
  };
}
