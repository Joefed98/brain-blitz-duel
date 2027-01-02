/** Cue Ball live's picture before a round: the table from above, a few shots in. */
import { CardStill } from "@/components/puzzles/CardStill";
import { POOL_CUE, POOL_H, POOL_W, type PoolBall } from "@/lib/arcade/pool";
import { drawPool } from "@/lib/arcade/pool.renderer";
import { cueBallTableState } from "./drawn";
import { cueBallLiveGame } from "./game";

const AT: Record<number, [number, number]> = { 0: [150, 560], 1: [262, 250], 3: [96, 210], 5: [300, 420], 8: [195, 300], 10: [120, 380], 12: [250, 130], 14: [310, 610], 15: [84, 500] };

export default function Still() {
  return (
    <CardStill
      width={POOL_W}
      height={POOL_H}
      shownW={150}
      art={{ game: "pool", names: ["table"] }}
      caption="You take turns on one table. Yours are the plain balls."
      draw={(ctx, size) => {
        const { table } = cueBallLiveGame.init(1, { level: "normal", decider: false }).play;
        const balls: PoolBall[] = table.balls.map((b) => (AT[b.id] ? { ...b, x: AT[b.id]![0] * 256, y: AT[b.id]![1] * 256 } : { ...b, down: 1 }));
        const white = balls.find((b) => b.id === POOL_CUE)!;
        const to = balls.find((b) => b.id === 1)!;
        const long = Math.hypot(to.x - white.x, to.y - white.y);
        ctx.save();
        ctx.scale(size.width / POOL_W, size.width / POOL_W);
        drawPool(ctx, { ...cueBallTableState({ ...table, balls }, 0, 1), phase: 0 }, { dx: (to.x - white.x) / long, dy: (to.y - white.y) / long, power: 0.4, back: 32, spinX: 0, spinY: 0, preview: "normal" }, false);
        ctx.restore();
      }}
    />
  );
}
