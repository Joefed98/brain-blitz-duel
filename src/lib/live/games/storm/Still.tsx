/** The Storm live's picture before a round: the storm, both sparks, and lightning sent from one to the other. */
import { CardStill } from "@/components/puzzles/CardStill";
import { STORM_H, STORM_INPUT_TARGET, STORM_W, type StormState } from "@/lib/arcade/storm";
import { NO_ATTACK } from "../kit/attack";
import { drawStormLiveArena } from "./arena.renderer";
import { stormLiveGame } from "./game";

/** A few seconds in, the spark on its way to the gold. */
function picture(): StormState {
  let s = stormLiveGame.init(7, { level: "normal", decider: false });
  for (let t = 1; t <= 455; t++) {
    const { run } = s.seats[0];
    const cell = run.plan.cells.find((c, i) => t >= c.t0 && t <= c.end && !(run.got & (1 << i)));
    const to = cell ? { t, k: STORM_INPUT_TARGET, a: cell.x >> 8, b: cell.y >> 8, c: 0, d: 0 } : null;
    s = stormLiveGame.step(s, [to, null]);
  }
  return s.seats[0].run;
}

export default function Still() {
  return (
    <CardStill
      width={STORM_W}
      height={STORM_H}
      shownW={190}
      caption="You share the storm. Orange lightning is theirs."
      draw={(ctx, size) => {
        const run = picture();
        const other = Array.from({ length: 9 }, (_, i) => ({ x: 255 + i * 4, y: 300 - i * 6 }));
        drawStormLiveArena(ctx, { run, tick: run.tick, volley: { xs: [60], at: run.tick - 30, go: run.tick + 24, end: run.tick + 40, hit: 0 }, lane: { ...NO_ATTACK, waiting: [{ n: 2, at: run.tick + 108, from: 1 }] }, moments: [], gold: { x: 0, y: 0 }, word: null, now: 0, other, own: true, still: true }, size, undefined, false);
      }}
    />
  );
}
