/** Word Thief live's numbers, all in one place (docs/live/versus/thief.md). Trial values: a change after the first live match needs a new rev. */
import type { Level } from "@/lib/levels/levels";

export interface ThiefLiveTuning {
  seconds: number;
  extraSeconds: number;
  /** Points that win at once. */
  target: number;
  /** Letters there at the start, the most the middle holds, and the ticks between two. */
  start: number;
  most: number;
  every: number;
  /** A word that doesn't count locks Enter for this long. */
  lock: number;
  /** Letters or a word used this few ticks ago: a word with them was late, not wrong. */
  late: number;
  first: number;
  least: Readonly<Record<Level, number>>;
  /** The letters a level leaves out. */
  without: Readonly<Record<Level, string>>;
  delayTicks: number;
}
export const THIEF_LIVE_TUNING: ThiefLiveTuning = {
  seconds: 90, extraSeconds: 30, target: 24, start: 8, most: 14, every: 120, lock: 90, late: 75, first: 30,
  least: { easy: 3, normal: 3, hard: 4, expert: 4 }, without: { easy: "JQXZ", normal: "JQXZ", hard: "Q", expert: "Q" }, delayTicks: 18,
};
/** Points by length, the solo game's own (THIEF_POINTS). */
export const THIEF_WORTH: readonly number[] = [0, 0, 0, 1, 2, 4, 6, 9];
export const THIEF_LONGEST = 7;
