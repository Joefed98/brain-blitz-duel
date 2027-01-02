/** Puck Rush live as the room's TV shows it (docs/live/server-plan.md section 21): what the table, the clock and the line under it say at a moment. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { Watched } from "../../field/watch";
import type { TvGameRead, TvGameView } from "../../match/tvGames";
import { GOAL_MS } from "./action";
import { PUCK_RUSH_LIVE_PLAY, type PuckRushLiveState } from "./game";
import { drawPuckRushTv, type TvTrail } from "./tableTv.renderer";
import { puckRushTvLine } from "./tv";
import { PUCK_RUSH_LIVE_DRAWING, PUCK_RUSH_LIVE_TUNING } from "./tuning";

export function tvView(names: readonly [string, string], inks: readonly [string, string]): TvGameView {
  let points: { seat: 0 | 1; tick: number }[] = [];
  let wonAt = -Infinity;
  const trail: TvTrail = [];
  let read: TvGameRead = { points: [0, 0], clock: "", last: false, line: "", won: null };
  return {
    read(w, now) {
      const seen = w as Watched<PuckRushLiveState>;
      const s = seen.a;
      const [a, b] = s.goals;
      // A screen that came in the middle, or a match gone back to before a goal, learns the score but not its order.
      const early = points.length === 0 && a + b > 1;
      if (points.length > a + b) points = [];
      for (const seat of [0, 1] as const)
        while (points.filter((p) => p.seat === seat).length < s.goals[seat]) {
          points.push({ seat, tick: early ? -Infinity : seen.tick });
          if (!early) wonAt = now;
        }
      const over = s.tick / TICKS_PER_SECOND - PUCK_RUSH_LIVE_TUNING.seconds;
      const extra = s.decider === 1 && over > 0;
      const left = Math.max(0, Math.ceil(-over));
      const lead = a >= b ? 0 : 1;
      const held = Math.ceil((s.since + PUCK_RUSH_LIVE_TUNING.holdTicks - s.tick) / TICKS_PER_SECOND);
      const hold = s.phase === PUCK_RUSH_LIVE_PLAY && held <= PUCK_RUSH_LIVE_DRAWING.holdWarnSeconds ? { seat: s.side as 0 | 1, left: Math.max(1, held) } : null;
      const line =
        seen.over ? (a === b ? `Level at ${a}–${b}` : `${names[lead]} wins ${Math.max(a, b)}–${Math.min(a, b)}`)
        : puckRushTvLine({ points, tick: seen.tick, extra, hold }, names);
      read = { points: [a, b], clock: extra ? `+${Math.ceil(over)}` : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`, last: extra || left <= 10, line, won: now - wonAt < GOAL_MS ? points[points.length - 1]!.seat : null };
      return read;
    },
    draw(ctx, w, now, size) {
      drawPuckRushTv(ctx, { seen: w as Watched<PuckRushLiveState>, inks, points: read.points, won: read.won, glow: Math.max(0, 1 - (now - wonAt) / GOAL_MS), trail, now, size });
    },
  };
}
