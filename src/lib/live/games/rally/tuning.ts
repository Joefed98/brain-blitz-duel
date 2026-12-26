/**
 * Rally live: every number still on trial, in one place for Joe's tuning (docs/gameplay/games/rally.md "Live proposal").
 * Plain data. Try others with `bun scripts/live-rally-play.ts --cap=4000 --delay=12` (names below), then write the ones Joe
 * picks here. Once a room deals the game, a change needs the next rallyLiveRev.
 */
export interface RallyLiveTuning {
  /** First to this many points (the page's trial). */
  winPoints: number;
  /** The match's length, seconds (the page's trial), and the most a drawn decider adds. */
  seconds: number;
  extraSeconds: number;
  /** Ticks between a point and the next serve; the clock runs on. */
  serveTicks: number;
  /** Ticks before the first serve. */
  firstServeTicks: number;
  /** The ball's speed at every serve, and its most, 1/256 px a tick. */
  startSpeed: number;
  capSpeed: number;
  /** Each return speeds the ball up to this per cent. */
  growPct: number;
  /** The paddle's width, px (even). It never narrows. */
  paddleW: number;
  /** How far the paddle's edge turns a return: its sideways share of the speed, /256. */
  steer: number;
  /** A return or bounce is never flatter than this share of the speed along the court, /256. */
  steepest: number;
  /** A serve's sideways share of the speed, at most, /256. */
  serveLean: number;
  /** How far behind real time the server settles a tick (9 = 150 ms). */
  delayTicks: number;
}

export const RALLY_LIVE_TUNING: RallyLiveTuning = {
  winPoints: 5,
  seconds: 60,
  extraSeconds: 60,
  serveTicks: 75,
  firstServeTicks: 45,
  startSpeed: 1400,
  // Raised from 3400 on 24 Dec 2026 (Joe: raise the cap first). At 3400 steady players rallied on without a point.
  capSpeed: 4600,
  growPct: 107,
  paddleW: 84,
  steer: 150,
  steepest: 102,
  serveLean: 80,
  delayTicks: 9,
};
