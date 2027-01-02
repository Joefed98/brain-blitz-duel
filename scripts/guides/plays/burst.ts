import { burstGameFor, type BurstState } from "../../../src/lib/arcade/burst";
import { BURST_REV_FUSION } from "../../../src/lib/arcade/burstFusion";
import { decodeBurstRun } from "../../../src/lib/duel/burst";
import { readWins } from "../../burst18-deal";
import type { GuidePlay } from "../record";
import { SimRun } from "../plays-lib/simrun";

const W = 390;
const H = 792;
const LEFT = [29, 730] as const;
const RIGHT = [361, 730] as const;
const FIRE = [200, 524] as const;

/**
 * The example's own proved 200-point run (scripts/fixtures/burst18-wins.json.gz), its end: the last big atom is split so that
 * both pairs of its halves meet, each with a ringed one, and the two fusions clear everything left.
 */
export default (async (d) => {
  const { seed } = d.puzzle as { seed: number };
  const win = readWins().normal.find((w) => w.seed === seed)!;
  return (log) => {
    const events = decodeBurstRun(win.raw)!.events;
    const game = burstGameFor(BURST_REV_FUSION, "normal");
    const run = new SimRun<BurstState>(game.init(seed), [], game as never, 0);
    const finger = (kind: 0 | 1 | 2, [x, y]: readonly [number, number]) => run.touch(kind, x / W, y / H);
    let held: readonly [number, number] | null = null;
    let i = 0;
    const play = (to: number) => {
      while (run.s.tick < to) {
        const e = events[i]?.t === run.s.tick + 1 ? events[i++]! : null;
        if (e) {
          // A direction is an arrow held; the place he stops, its release. A beam is a tap higher up.
          const way = e.k === 7 ? (e.a === 0 ? LEFT : e.a === W ? RIGHT : null) : null;
          if (held && way !== held) finger(2, held);
          if (way && way !== held) finger(0, way);
          held = way;
          if (e.k === 0) {
            finger(0, FIRE);
            finger(2, FIRE);
          }
        }
        run.step(e);
      }
    };
    play(2110);
    run.start("fuse");
    play(2237);
    if (run.s.balls.length !== 4) throw new Error("not the four it splits into");
    d.log(run.s.balls.map((b) => `${b.size}${b.unstable ? "*" : ""} ${Math.round(b.x / 256)},${Math.round(b.y / 256)}`).join("; "), `fusions ${run.s.fu!.fusions}`);
    play(2274);
    d.log(`left ${run.s.balls.length}, done ${run.s.done}, fusions ${run.s.fu!.fusions}`);
    run.end(1300);
    log.runs ??= [];
    // Told at the demo's size (its play screen was 16 px taller), so that both can be in one guide.
    log.h = H;
    run.into(log, seed);
  };
}) satisfies GuidePlay;
