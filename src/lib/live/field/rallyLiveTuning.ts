/**
 * Rally live: every number still on trial, in one place for Joe's tuning (docs/gameplay/games/rally.md "Live
 * proposal"). Plain data. Once a room deals the game, a change here needs the next rallyLiveRev.
 */
export const RALLY_LIVE_TUNING = {
  /** First to this many points (the page's trial). */
  winPoints: 5,
  /** The match's length, seconds (the page's trial). */
  seconds: 60,
  /** Ticks between a point and the next serve; the clock runs on. */
  serveTicks: 75,
  /** Ticks before the first serve. */
  firstServeTicks: 45,
  /** The ball's speed at every serve, and its most, 1/256 px a tick. */
  startSpeed: 1400,
  capSpeed: 3400,
  /** Each return speeds the ball up to this per cent. */
  growPct: 107,
  /** The paddle's width, px (even). It never narrows. */
  paddleW: 84,
  /** How far the paddle's edge turns a return: its sideways share of the speed, /256. */
  steer: 150,
  /** A return or bounce is never flatter than this share of the speed along the court, /256. */
  steepest: 102,
  /** A serve's sideways share of the speed, at most, /256. */
  serveLean: 80,
} as const;
