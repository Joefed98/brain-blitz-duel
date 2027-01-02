/** Cue Ball live as the room's TV shows it: the table on its side, framed in the shooter's colour, and their shot clock under it. */
import { preloadSportsSprites } from "@/lib/arcade/sportsSprites";
import type { Watched } from "../../field/watch";
import type { TvGameRead, TvGameView } from "../../match/tvGames";
import { cueBallPoints, type CueBallLiveState } from "./game";
import { clockOf } from "./hud";
import { drawCueBallTv } from "./tableTv.renderer";
import { cueBallTvLine } from "./tv";

export function tvView(names: readonly [string, string], inks: readonly [string, string]): TvGameView {
  preloadSportsSprites("pool", ["table"]);
  const tops: [number, number] = [Infinity, Infinity];
  return {
    read(w): TvGameRead {
      const { a, over } = w as Watched<CueBallLiveState>;
      const clock = clockOf(a.tick, a.play.table.decider);
      const { table } = a.play;
      const ended = over || table.blackTo !== null;
      return { points: [cueBallPoints(table, 0), cueBallPoints(table, 1)], clock: clock.text, last: clock.extra || clock.left <= 10, line: cueBallTvLine(a, names, { extra: clock.extra, over: ended }), won: ended ? (table.blackTo as 0 | 1 | null) : null };
    },
    draw: (ctx, w, _now, size) => drawCueBallTv(ctx, w as Watched<CueBallLiveState>, inks, tops, size),
  };
}
