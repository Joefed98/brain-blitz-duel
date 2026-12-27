/**
 * Puck Rush live: every number that shapes the feel, in one place for Joe's tuning (docs/gameplay/games/puckrush.md
 * "Live"). Plain data, all Trial. Once a room deals the game, a change to `PUCK_RUSH_LIVE_TUNING` needs the next
 * puckRushLiveRev; `PUCK_RUSH_LIVE_DRAWING` only changes what a phone draws, so it never does.
 *
 * Lengths are in table units: the table is 2 wide and 3.6 long, and a puck is 0.17 across. Speeds are table units a
 * tick, 60 ticks a second. Today's solo game (puckRev 3) is named beside each number that differs from it.
 */
export const PUCK_RUSH_LIVE_TUNING = {
  /** First to this many goals. */
  winGoals: 5,
  /** The match's length, seconds (the clock runs on between goals), and the most a drawn decider adds. */
  seconds: 60,
  extraSeconds: 60,

  /** The stick's top speed (solo: the same) and the puck's (solo: 0.15). The puck's is the first number to try: lower
   *  gives the defender longer to see a shot, which also has to cover the time the shot takes to reach their phone. */
  stickMax: 0.115,
  puckMax: 0.1,
  /** Bounce between stick and puck, sixteenths: a resting puck leaves at (16 + this) / 16 of the stick's speed (solo: 5). */
  bounce: 5,
  /** A puck loses one part in this many of its speed a tick (solo: 256). Lower slows it sooner. */
  drag: 256,
  /** Speed kept off a rail, sixteenths (solo: 15). */
  railKeep: 15,

  /** Half the goal's width, both ends (solo: 0.4). */
  goalHalf: 0.4,
  /** How far a stick's centre goes: to each side, and back towards its own goal (solo: 0.85 and 1.65). Forward it always
   *  stops where it can just touch a puck on halfway, so the two sticks can never reach the same puck. */
  stickX: 0.85,
  stickBack: 1.65,
  /** Where each stick starts, back from halfway (solo: 1.35). */
  stickRest: 1.35,

  /** The puck lands this far back from halfway, and up to this far either side of the middle, for the player who
   *  conceded (the first goes to either player, by the seed). */
  serveBack: 0.8,
  serveX: 0.45,
  /** Ticks before the first puck lands, from a goal to the next puck dropping, and the drop itself. */
  firstServeTicks: 45,
  goalTicks: 45,
  serveTicks: 24,

  /** A puck kept in one half this many ticks goes to the other player (air hockey's seven seconds). */
  holdTicks: 420,

  /** How far behind real time the server settles a tick (9 = 150 ms, as Rally live). */
  delayTicks: 9,
};

export type PuckRushLiveTuning = typeof PUCK_RUSH_LIVE_TUNING;

/** How a phone hides the delay between the two players. Drawing only: no number here changes a match. */
export const PUCK_RUSH_LIVE_DRAWING = {
  /** Past halfway the puck is drawn up to as late as the other player's news is. It starts to fall behind at `from`
   *  table units past halfway (minus: still in your half) and is as late as their news at `to`. */
  from: -0.3,
  to: 0.4,
  /** How fast it falls behind, and catches up on its way back to you, ticks a tick. At 0.5 a puck looks half as fast as
   *  it is while falling behind; at 1 it looks twice as fast while catching up. */
  slow: 0.5,
  catchUp: 1,
  /** The camera: true shows the whole table, false is solo's lower one, which cuts off the corners nearest you. */
  wholeTable: true,
  /** The last seconds before a held puck is given away, counted on screen. */
  holdWarnSeconds: 3,
} as const;
