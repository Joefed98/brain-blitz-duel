/** The Divide live: every number still on trial, in one place (docs/live/versus/divide.md). Once a room deals the game, a change needs the next divideLiveRev. */
export interface DivideLiveTuning {
  /** The match's length, seconds, and the most a level decider adds. */
  seconds: number;
  extraSeconds: number;
  /** Squares (beacons' among them) that win at once. */
  target: number;
  /** What a beacon is worth to whoever holds the four squares under it. */
  beacon: number;
  /** A runner's speed out on the wire and on their own land, 1/256 px a tick (a square is 24 px). */
  speed: number;
  run: number;
  /** How long a touched wire smoulders before the flame runs (ticks), and how fast it runs, 1/256 square a tick. */
  smoulder: number;
  fire: number;
  /** Ticks out after being caught. */
  down: number;
  /** A spark's speed, 1/256 px a tick. */
  spark: number;
  /** How far behind real time the server settles a tick (12 = 200 ms). */
  delayTicks: number;
}

export const DIVIDE_LIVE_TUNING: DivideLiveTuning = {
  seconds: 60,
  extraSeconds: 30,
  target: 385,
  beacon: 20,
  speed: 717,
  run: 1126,
  smoulder: 12,
  fire: 90,
  down: 60,
  spark: 540,
  delayTicks: 12,
};
