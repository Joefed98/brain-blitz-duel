/** A Cue Ball live player for the screen check, which has to reach the black inside a minute: it looks for a shot that pots, by playing each one out. Not a check. */
import { POOL_INPUT_SHOT, POOL_REV } from "../src/lib/arcade/pool";
import { cueBallBlackOpen, cueBallLiveGame, cueBallMine, type CueBallLiveState } from "../src/lib/live/games/cueball/game";
import { candidates, NO_SPIN, powerFor, shotFor } from "./pool-oracle";

export type Press = { k: number; p: number[] };

function played(s: CueBallLiveState, seat: number, [a = 0, b = 0, c = 0, d = 0]: readonly number[]): CueBallLiveState {
  let now = cueBallLiveGame.step(s, [0, 1].map((i) => (i === seat ? { t: s.tick + 1, k: POOL_INPUT_SHOT, a, b, c, d } : null)));
  for (let i = 0; i < 1500 && now.play.moving && !cueBallLiveGame.isOver(now); i++) now = cueBallLiveGame.step(now, [null, null]);
  return now;
}
/** What a shot comes to for `seat`: balls of theirs down, -1 for a foul or the match lost, 9 for the match won. */
function comesTo(s: CueBallLiveState, seat: number, p: readonly number[]): number {
  const down = (x: CueBallLiveState) => x.play.table.balls.filter((q) => q.down && (seat ? q.id > 8 : q.id > 0 && q.id < 8)).length;
  const now = played(s, seat, p);
  if (cueBallLiveGame.isOver(now)) return cueBallLiveGame.standing(now).winner === seat ? 9 : -1;
  return now.play.turn === seat && now.play.table.hand === 0 ? down(now) - down(s) : -1;
}

/** A shot that pots, and still pots a hair to either side and a little softer; the one it was given when there is none to be found in `ms`. */
export function pottingShot(s: CueBallLiveState, seat: number, or: Press, ms = 700): Press {
  const end = performance.now() + ms;
  const t = s.play.table;
  const mine = cueBallMine(t.balls, seat);
  const up = mine.filter((b) => !b.down && b.id >= 1 && b.id <= 7).length;
  let best: Press | null = null;
  for (const way of candidates(mine, 80, cueBallBlackOpen(t, seat) ? up : 0, POOL_REV)) {
    for (const k of [0.8, 1.1, 0.6]) {
      if (performance.now() > end) return best ?? or;
      const at = (off: number, less = 0) => shotFor(way.angle + off, Math.max(40, Math.min(1000, Math.round(powerFor(way.cueDist, way.objDist, way.cut) * k) - less)), NO_SPIN, POOL_REV);
      const shot = at(0);
      const p = [shot.a, shot.b, shot.c, shot.d];
      if (comesTo(s, seat, p) <= 0) continue;
      best ??= { k: POOL_INPUT_SHOT, p };
      if (([[-0.0015, 3], [0.0015, 3], [0, 7]] as const).every(([off, less]) => { const x = at(off, less); return comesTo(s, seat, [x.a, x.b, x.c, x.d]) > 0; })) return { k: POOL_INPUT_SHOT, p };
    }
  }
  return best ?? or;
}

/** A soft shot that touches nothing. */
export function missingShot(s: CueBallLiveState, seat: number, or: Press): Press {
  for (let i = 0; i < 24; i++) {
    const shot = shotFor((i * Math.PI) / 12, 90, NO_SPIN, POOL_REV);
    const p = [shot.a, shot.b, shot.c, shot.d];
    if (played(s, seat, p).play.table.call?.what === "no-ball") return { k: POOL_INPUT_SHOT, p };
  }
  return or;
}
