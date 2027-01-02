/** Trio live's numbers, all in one place (docs/live/versus/trio.md). Trial values: a change after the first live match needs a new rev. */
export interface TrioLiveTuning {
  seconds: number;
  extraSeconds: number;
  /** Points that win at once. */
  target: number;
  trio: number;
  /** One whose tiles differ in every way. */
  full: number;
  /** What a wrong claim costs, and how long it locks. */
  wrong: number;
  lock: number;
  /** A claim on a tile taken this few ticks ago was late, not wrong. */
  late: number;
  /** The fewest trios on a full table. */
  least: number;
  /** Ticks: before the first table, and before the new tiles are there. */
  first: number;
  again: number;
  delayTicks: number;
}
export const TRIO_LIVE_TUNING: TrioLiveTuning = { seconds: 90, extraSeconds: 30, target: 10, trio: 1, full: 2, wrong: 1, lock: 90, late: 75, least: 2, first: 30, again: 33, delayTicks: 18 };
