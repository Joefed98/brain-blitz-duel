/**
 * Blockzone versus: every number that shapes the feel, in one place for Joe's tuning (docs/live/games/blockzone.md). Plain
 * data. Try others with `bun scripts/live-blockzone-play.ts --warn=2000 --four=5`, then write the ones Joe picks here. Once
 * a room deals the game, a change here needs the next blockzoneLiveRev.
 */
type PerRows = readonly [number, number, number, number, number];
export interface BlockzoneLiveTuning {
  seconds: number;
  extraSeconds: number;
  sends: PerRows;
  cancels: PerRows;
  cascadeSends: number;
  cascadeCancels: number;
  warnTicks: number;
  gravityPct: number;
  lockTicks: number;
  buzzer: "stack" | "points";
  previews: number;
  delayTicks: number;
}

export const BLOCKZONE_LIVE_TUNING: BlockzoneLiveTuning = {
  /** The match's length, seconds. 90 at most: the well's own clock (blockfallRev 6) stops there. */
  seconds: 90,
  /** The most a ranked or knockout match that is level at the buzzer plays on: the next row cleared wins it. */
  extraSeconds: 30,
  /** Rows sent by a placement that clears 0, 1, 2, 3 or 4 rows at once. */
  sends: [0, 0, 1, 2, 4],
  /**
   * Waiting rows the same placement cancels, before anything is sent; what it cancels comes off what it sends. The page's
   * "counter pending attacks first": a clear cancels at the strength it sends, so one row on its own cancels nothing.
   */
  cancels: [0, 0, 1, 2, 4],
  /** Rows sent, and waiting rows cancelled, by each row a cascade clears (the page: cascades send nothing). */
  cascadeSends: 0,
  cascadeCancels: 0,
  /** How long sent rows wait in the other player's queue before they land, ticks (60 a second). At least twice `delayTicks`. */
  warnTicks: 180,
  /** The fall: a share of Blockzone Normal's ticks a row (higher is slower), and the ticks a resting piece waits to lock. */
  gravityPct: 100,
  lockTicks: 30,
  /**
   * What decides it when both are still in at the buzzer: "points" (Joe, 24 Dec 2026), Blockzone's points out of 200, then
   * the lower stack with waiting rows counted; "stack" leaves the points out. Level on both is a draw, or extra time in a
   * ranked or knockout match. Topping out loses at once, whatever the points.
   */
  buzzer: "points",
  /** The next pieces shown. */
  previews: 3,
  /**
   * How far behind real time the server settles a tick (30 = half a second). A press that arrives this late still counts on
   * the moment it was made. The warning hides it, so nobody waits for it.
   */
  delayTicks: 30,
};
