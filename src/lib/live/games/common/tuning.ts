/** Common Ground live's numbers, all in one place (docs/live/versus/common.md). Trial values: a change after the first live match needs a new rev. */
export interface CommonLiveTuning {
  seconds: number;
  extraSeconds: number;
  /** Points that win at once. */
  target: number;
  /** Small cards a ground has, the last of them gold; how many lie out at once; what each kind is worth. */
  cards: number;
  out: number;
  card: number;
  gold: number;
  /** What a wrong tap costs, and how long it locks. */
  wrong: number;
  lock: number;
  /** A tap on a card taken this few ticks ago was late, not wrong. */
  late: number;
  /** Ticks: before the first ground; before a new card is out; before the gold one; between two grounds; and with nothing found. */
  first: number;
  again: number;
  pause: number;
  next: number;
  stuck: number;
  delayTicks: number;
}
export const COMMON_LIVE_TUNING: CommonLiveTuning = { seconds: 60, extraSeconds: 30, target: 20, cards: 5, out: 3, card: 1, gold: 2, wrong: 1, lock: 60, late: 60, first: 30, again: 24, pause: 36, next: 54, stuck: 720, delayTicks: 18 };
