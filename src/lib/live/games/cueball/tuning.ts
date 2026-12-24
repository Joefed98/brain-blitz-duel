/**
 * Cue Ball live: every number still on trial, in one place for Joe's tuning (docs/live/games/cue-ball.md). Plain data. The
 * table, the balls, the cue and what a pot is worth are Cue Ball's own (src/lib/arcade/pool.ts), not copied here. Once a
 * room deals the game, a change needs the next cueBallLiveRev.
 */
export interface CueBallLiveTuning {
  /** The shot clock, seconds: from the balls at rest to the strike. */
  shotSeconds: number;
  /** The clock shows 0 this many ticks before it really runs out, so a shot played at 0 still reaches the server in time. */
  graceTicks: number;
  /** The match's length from the break, seconds. A shot already played rolls out. */
  seconds: number;
  /** The most a level decider adds, seconds. */
  extraSeconds: number;
  /** The lag: how long to play it, its hardest pull (px a tick; the same pull on the table is 20), how often it is retaken. */
  lagSeconds: number;
  lagMaxV: number;
  lagRetakes: number;
  /** Two lags this close (px) are level. */
  lagLevelPx: number;
  /** How long a lag's result stays up, seconds: before the retake, or before the break. */
  lagShowSeconds: number;
  /** A break is struck harder than any other shot, by this per cent: the table's own hardest shot leaves the pack closed. */
  breakPct: number;
  /** The break must move this many balls this far (px) from the pack, or pot one. */
  breakSpread: number;
  breakMovedPx: number;
  /** How many failed breaks are racked again (each time for the other player); after that the table is played as it lies. */
  reracks: number;
}

export const CUE_BALL_LIVE_TUNING: CueBallLiveTuning = {
  shotSeconds: 20,
  graceTicks: 30,
  seconds: 300,
  extraSeconds: 120,
  lagSeconds: 8,
  lagMaxV: 28,
  lagRetakes: 1,
  lagLevelPx: 1,
  lagShowSeconds: 2,
  breakPct: 180,
  breakSpread: 4,
  breakMovedPx: 24,
  reracks: 2,
};
