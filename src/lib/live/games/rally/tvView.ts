/** Rally live as the room's TV shows it (docs/live/server-plan.md section 21): what the court, the clock and the line under it say at a moment. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { Watched } from "../../field/watch";
import type { TvGameRead, TvGameView } from "../../match/tvGames";
import { POINT_MS } from "./action";
import { drawRallyTvCourt } from "./courtTv.renderer";
import type { RallyLiveState } from "./game";
import { rallyTvLine } from "./tv";
import { RALLY_LIVE_TUNING } from "./tuning";
import { PADDLE_EASE_MS } from "./view";

export function tvView(names: readonly [string, string], inks: readonly [string, string]): TvGameView {
  let points: { seat: 0 | 1; tick: number }[] = [];
  let wonAt = -Infinity;
  let was: { now: number; paddle: [number, number] } | null = null;
  const trail: { x: number; y: number }[] = [];
  let read: TvGameRead = { points: [0, 0], clock: "", last: false, line: "", won: null };
  return {
    read(w, now) {
      const seen = w as Watched<RallyLiveState>;
      const [a, b] = seen.a.points;
      // A screen that came in the middle, or a match gone back to before a point, learns the score but not its order.
      const early = points.length === 0 && a + b > 1;
      if (points.length > a + b) points = [];
      for (const seat of [0, 1] as const)
        while (points.filter((p) => p.seat === seat).length < seen.a.points[seat]) {
          points.push({ seat, tick: early ? -Infinity : seen.tick });
          if (!early) wonAt = now;
        }
      const over = seen.a.tick / TICKS_PER_SECOND - RALLY_LIVE_TUNING.seconds;
      const extra = seen.a.decider === 1 && over > 0;
      const left = Math.max(0, Math.ceil(-over));
      const lead = a >= b ? 0 : 1;
      const line =
        seen.over ? (a === b ? `Level at ${a}–${b}` : `${names[lead]} wins ${Math.max(a, b)}–${Math.min(a, b)}`)
        : rallyTvLine({ points, tick: seen.tick, extra }, names);
      read = { points: [a, b], clock: extra ? `+${Math.ceil(over)}` : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`, last: extra || left <= 10, line, won: now - wonAt < POINT_MS ? points[points.length - 1]!.seat : null };
      return read;
    },
    draw(ctx, w, now, size) {
      const seen = w as Watched<RallyLiveState>;
      // A tap moves a paddle across the court in one tick: it is seen as a quick slide, as on the phones.
      const ease = was ? 1 - Math.exp(-(now - was.now) / PADDLE_EASE_MS) : 1;
      const paddle = ([0, 1] as const).map((seat) => {
        const to = seen.a.paddle[seat] + (seen.b.paddle[seat] - seen.a.paddle[seat]) * seen.share;
        return was ? was.paddle[seat] + (to - was.paddle[seat]) * ease : to;
      }) as [number, number];
      was = { now, paddle };
      drawRallyTvCourt(ctx, { seen, paddle, inks, points: read.points, won: read.won, trail, size });
    },
  };
}
