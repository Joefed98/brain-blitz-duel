/** The Storm live's numbers (docs/live/games/storm.md). Every one is a *trial* until Joe has played it. What every attack game shares is in ../kit/attack.ts. */
export const STORM_LIVE_TUNING = {
  /** Strikes a strike cell is worth before the streak (the kit adds one from the second in a row). */
  worth: 1,
  /** A sent strike's column, px, and the least clear ground between two, or between one and the storm's own lightning: the spark is 18 px wide. */
  width: 40,
  clear: 60,
  /** It is marked on the ground this long, then strikes for this long, ticks: the storm's own lightning strikes for 16. */
  mark: 54,
  strike: 16,
  /** It never comes while one of the storm's walls, sweeps, closing rings or lanes is dangerous this close to it, ticks. */
  around: 36,
  /** How far behind real time the server settles, ticks. Each player has their own arena, so it can be long. */
  delayTicks: 15,
};
export type StormLiveTuning = typeof STORM_LIVE_TUNING;
