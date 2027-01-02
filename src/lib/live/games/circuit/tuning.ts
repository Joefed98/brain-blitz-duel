/** The Circuit Duel live's numbers, all in one place (docs/live/versus/circuit.md). Trial values: a change after the first live match needs a new rev. */
export interface CircuitLiveTuning {
  seconds: number;
  extraSeconds: number;
  /** Points that win at once. */
  target: number;
  /** A terminal run through; then a loop: each tile inside it, each of them that is the rival's live wire besides, each terminal besides, the rival's spark caught in it. */
  gold: number;
  tile: number;
  wireIn: number;
  goldIn: number;
  trap: number;
  /** The sparks' speed at the start and at the end, in thousandths of a tile a second. */
  from: number;
  to: number;
  /** Percent faster for each tile joined up ahead, up to so many. */
  ready: number;
  readyMost: number;
  /** Tiles of live wire behind a spark. */
  wire: number;
  /** Ticks before the first start, after a loop and after burning out. */
  first: number;
  again: number;
  burnt: number;
  delayTicks: number;
}
export const CIRCUIT_LIVE_TUNING: CircuitLiveTuning = { seconds: 75, extraSeconds: 30, target: 12, gold: 1, tile: 1, wireIn: 1, goldIn: 2, trap: 2, from: 900, to: 1_500, ready: 15, readyMost: 4, wire: 12, first: 60, again: 30, burnt: 90, delayTicks: 10 };
