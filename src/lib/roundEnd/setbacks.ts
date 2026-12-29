/**
 * What last set a player back, for the games whose signed loss does not end the run (Joe, 24 Dec 2026): the round is lost
 * on the clock, and the loss finish shown is the one this names, or "clock" when nothing did. Read from the ended state,
 * never written to it. Each takes only the counters it reads, so no sim is imported here (Downhill's is downhillSetback.ts).
 * Where a run has one such cause, any count of it is the last one.
 */

/** Summit Ninja: a blade or a shuriken hit. */
export const ricochetSetback = (s: { hits: number }): "blade" | "clock" =>
  s.hits > 0 ? "blade" : "clock";

/** Grappler: put back by a river fall, a failed ledge or the chase. */
export const swingSetback = (s: { restarts?: number }): "grip" | "clock" =>
  (s.restarts ?? 0) > 0 ? "grip" : "clock";

/** Night Shift: seen, and sent back to the floor's entrance. */
export const nightshiftSetback = (s: { seen: number }): "beam" | "clock" =>
  s.seen > 0 ? "beam" : "clock";

/** Vertigo: over the edge, and back to the last checkpoint. */
export const vertigoSetback = (s: { falls?: number }): "edge" | "clock" =>
  (s.falls ?? 0) > 0 ? "edge" : "clock";

/** Apex: off the tarmac or into the tyres. The sim holds no rivals, so this is the run's only lost place. */
export const racingSetback = (s: { contacts: number }): "overtaken" | "clock" =>
  s.contacts > 0 ? "overtaken" : "clock";

/** Puck Rush: a shot the keeper stopped. "conceded" is the live match's: nothing is scored against you in this game. */
export const puckrushSetback = (s: { saves: number }): "save" | "clock" =>
  s.saves > 0 ? "save" : "clock";
