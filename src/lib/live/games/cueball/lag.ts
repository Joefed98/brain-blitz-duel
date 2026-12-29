/**
 * The lag for the break (docs/gameplay/games/pool.md, "Live"): both players strike a white up the table at the same moment,
 * each in their own half. It must touch the far cushion; the one that comes to rest nearest the cushion it started from
 * breaks. The pull alone matters: the shot is always straight. The line they start from moves with the seed, so the right
 * pull is judged each time and can't be learnt.
 *
 *  - A lag not played in time, or one that never reached the far cushion, loses to one that did.
 *  - Level (or both failed): once more. Level again: a seeded toss.
 */
import { clampInt, fp, rngBelow, type ArcadeInputEvent } from "@/lib/arcade/engine";
import { POOL_BALL_R_V7_UNITS as R, POOL_BAULK_Y, POOL_CB, POOL_CL, POOL_CR, POOL_POWER_MAX, POOL_SHOT_CAP, poolRollTick, type PoolBall } from "@/lib/arcade/pool";
import type { OpenerSpec } from "../opener";
import { CUE_BALL_LIVE_TUNING, type CueBallLiveTuning } from "./tuning";

/** Input kind 3: the lag. a = the power, 1 to 1000. */
export const CUE_BALL_INPUT_LAG = 3;
const QUARTER = (POOL_CR - POOL_CL) / 4;
/** Each seat's lane, world px. */
export const LAG_X = [POOL_CL + QUARTER, POOL_CR - QUARTER] as const;
/** How far up or down the start line can be from the baulk line, px. */
const LINE_SPREAD = 60;

export interface LagState {
  tick: number;
  seed: number;
  /** The start line, units. */
  line: number;
  /** Each seat's white, the tick it was struck (0: not yet), whether it has met the far cushion, and whether it has stopped. */
  whites: readonly PoolBall[];
  struck: readonly number[];
  far: readonly boolean[];
  still: readonly boolean[];
  /** The tick this try begins after, and the tries before it. */
  since: number;
  retakes: number;
  /** How far each came to rest from the near cushion, units (-1: failed), once this try is settled; for the reveal. */
  last: readonly number[] | null;
  first: number | null;
}

const line = (seed: number, retakes: number): number => fp(POOL_BAULK_Y - LINE_SPREAD + rngBelow((seed ^ 0x1a90 ^ Math.imul(retakes + 1, 0x9e3779b1)) | 0, 2 * LINE_SPREAD + 1).value);
const fresh = (seed: number, tick: number, retakes: number, last: LagState["last"]): LagState => {
  const y = line(seed, retakes);
  return { tick, seed, line: y, whites: LAG_X.map((x) => ({ id: 0, x: fp(x), y, vx: 0, vy: 0, down: 0 })), struck: [0, 0], far: [false, false], still: [false, false], since: tick, retakes, last, first: null };
};

/** The lag's speed for a pull, units a tick. */
export const lagSpeed = (power: number, t: CueBallLiveTuning = CUE_BALL_LIVE_TUNING): number => fp(1) + Math.trunc(((fp(t.lagMaxV) - fp(1)) * clampInt(Math.trunc(power), 1, POOL_POWER_MAX)) / POOL_POWER_MAX);

export function cueBallLag(t: CueBallLiveTuning = CUE_BALL_LIVE_TUNING): OpenerSpec<LagState> {
  const window = t.lagSeconds * 60 + t.graceTicks;
  const showTicks = t.lagShowSeconds * 60;
  return {
    maxTicks: (t.lagRetakes + 1) * (window + POOL_SHOT_CAP + 1) + t.lagRetakes * showTicks,
    showTicks,
    init: (seed) => fresh(seed, 0, 0, null),
    step: (s, inputs) => {
      const tick = s.tick + 1;
      if (tick <= s.since || s.first !== null) return { ...s, tick };
      const struck = s.struck.map((at, i) => (!at && inputs[i]?.k === CUE_BALL_INPUT_LAG && tick - s.since <= window ? tick : at));
      const far = [...s.far];
      const still = [...s.still];
      const whites = s.whites.map((ball, i) => {
        if (!struck[i] || still[i]) return ball;
        const b = struck[i] === tick ? { ...ball, vy: -lagSpeed(inputs[i]!.a, t) } : { ...ball };
        const up = b.vy < 0;
        const roll = poolRollTick([b], { firstHit: -1, topBack: 0, side: 0, sideLeft: 0 }, tick - struck[i]! + 1, R);
        if (up && b.vy > 0) far[i] = true;
        if (roll.still) still[i] = true;
        return b;
      });
      const waiting = struck.some((at) => !at) && tick - s.since < window;
      const rolling = struck.some((at, i) => at > 0 && !still[i]);
      const now = { ...s, tick, struck, far, still, whites };
      if (waiting || rolling) return now;
      const last = whites.map((b, i) => (far[i] ? Math.max(0, fp(POOL_CB) - R - b.y) : -1));
      const [a, b] = [last[0]!, last[1]!];
      const level = a < 0 || b < 0 ? a < 0 && b < 0 : Math.abs(a - b) <= fp(t.lagLevelPx);
      if (level && s.retakes < t.lagRetakes) return { ...fresh(s.seed, tick + showTicks, s.retakes + 1, last), tick };
      const first = level ? rngBelow((s.seed ^ 0x70552a11) | 0, 2).value : b < 0 || (a >= 0 && a < b) ? 0 : 1;
      return { ...now, last, first };
    },
    first: (s) => s.first,
    sums: (s) => [s.since, s.retakes, ...s.struck, ...s.whites.flatMap((b) => [b.x, b.y, b.vy]), ...s.far.map(Number), ...s.still.map(Number), s.first ?? -1],
    since: (s) => s.since,
    sealed: (s) => s.first === null && s.struck.some((at) => !at) && s.tick - s.since < window,
  };
}
