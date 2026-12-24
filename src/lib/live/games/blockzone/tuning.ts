/**
 * Blockzone versus: every number that shapes the feel, in one place for Joe's tuning (docs/live/games/blockzone.md). Plain
 * data. Once a room deals the game, a change here needs the next blockzoneLiveRev.
 */
export const BLOCKZONE_LIVE_TUNING = {
  /** The match's length, seconds. 90 at most: the well's own clock (blockfallRev 6) stops there. */
  seconds: 90,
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
  /** How long sent rows wait in the other player's queue before they land, ticks (60 a second). */
  warnTicks: 180,
  /** The fall: a share of Blockzone Normal's ticks a row (higher is slower), and the ticks a resting piece waits to lock. */
  gravityPct: 100,
  lockTicks: 30,
  /**
   * What decides it when both are still in at the buzzer: "stack", the lower stack with waiting rows counted, then more
   * rows cleared; or "points", Blockzone's points out of 200, then the lower stack. Level on both is a draw.
   */
  buzzer: "stack" as "stack" | "points",
  /** The next pieces shown. */
  previews: 3,
} as const;
