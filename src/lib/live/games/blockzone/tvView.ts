/** Live Blockzone as the room's TV shows it (docs/live/server-plan.md section 21; pictures 9A-3): both wells side by side, what flies between them, and how many rows are on their way. */
import { TICKS_PER_SECOND } from "@/lib/arcade/engine";
import type { Watched } from "../../field/watch";
import type { TvGameRead, TvGameView } from "../../match/tvGames";
import { waitingIn } from "../kit/attack";
import { AttackWatch } from "../kit/attackWatch";
import { BLOCKZONE_TRADE, blockzoneTradeGame, type BlockzoneTradeState } from "./trade";
import { tradeTvLine } from "./tradeTv";
import { drawPair } from "./wells.renderer";

/** On the TV's own 1292 × 675: each well's picture, and where the two stand. */
const COURT_W = 1292;
const WELL_W = 430;
const LEFT = [130, COURT_W - 130 - WELL_W] as const;

export function tvView(names: readonly [string, string], inks: readonly [string, string]): TvGameView {
  const watches = [new AttackWatch(), new AttackWatch()] as const;
  let moments: [ReturnType<AttackWatch["frame"]>, ReturnType<AttackWatch["frame"]>] = [[], []];
  let was = -1;
  return {
    read(w, now): TvGameRead {
      const seen = w as Watched<BlockzoneTradeState>;
      const s = seen.a;
      // A match that carries on from earlier, or a screen that has just come.
      if (s.tick < was || s.tick - was > 2 * TICKS_PER_SECOND) watches.forEach((x) => x.jump());
      was = s.tick;
      moments = [watches[0].frame(s.seats[0].lane, now), watches[1].frame(s.seats[1].lane, now)];
      const { points, winner } = blockzoneTradeGame.standing(s);
      const over = s.tick / TICKS_PER_SECOND - BLOCKZONE_TRADE.seconds;
      const left = Math.max(0, Math.ceil(-over));
      const ended = seen.over || s.seats.some((p) => p.well.ended === 2);
      return {
        points: [points[0]!, points[1]!], clock: s.extra && over > 0 ? `+${Math.ceil(over)}` : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`, last: !!s.extra || left <= 10,
        line: tradeTvLine(s, moments, now, names, { over: seen.over, winner }), won: ended && (winner === 0 || winner === 1) ? winner : null,
      };
    },
    draw(ctx: CanvasRenderingContext2D, w, now, { width, height }) {
      const seen = w as Watched<BlockzoneTradeState>;
      const s = seen.a;
      const k = width / COURT_W;
      const H = height / k;
      ctx.save();
      ctx.scale(k, k);
      drawPair(ctx, s.seats, COURT_W, H, { wells: [WELL_W, H], top: 0, left: LEFT }, {
        moments, now, tick: seen.tick, still: false, inks, dim: [0, 1].map((i) => seen.quiet[i] !== null || s.seats[i]!.well.ended === 2) as [boolean, boolean],
      });
      // Between them: what is on its way, and to whom.
      const coming = s.seats.map((p) => waitingIn(p.lane));
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      for (const to of [0, 1] as const) {
        const n = coming[to]!;
        if (!n) continue;
        const [x, y, way] = [COURT_W / 2, to ? 250 : 470, to ? 1 : -1];
        ctx.fillStyle = inks[1 - to]!;
        ctx.beginPath();
        for (const [dx, dy] of [[-46, -9], [14, -9], [14, -26], [50, 0], [14, 26], [14, 9], [-46, 9]] as const) ctx.lineTo(x + way * dx, y + dy);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = `800 50px Archivo`;
        ctx.fillText(String(n), x, y + 78);
        ctx.font = `600 28px Archivo`;
        ctx.fillText(n === 1 ? "row" : "rows", x, y + 110);
      }
      ctx.restore();
    },
  };
}
