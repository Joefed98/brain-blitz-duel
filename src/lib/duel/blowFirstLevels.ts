/**
 * Who Blows First's four levels (blowRev 1, 27 Dec 2026, docs/history/puzzles.md "Who Blows First"): plain data, one row
 * a level, listed in GAME_LEVELS. The beat is one second at every level: a harder level asks for harder sums and more to
 * hold in the head, and for closer calls, never quicker fingers. Every figure is a trial value for Joe's tuning. The deal copies what the replay
 * needs into the stored puzzle, so a later change here never changes a stored run.
 */
export interface BlowLevel {
  /** Sockets in the rack, and the bombs in the run. */
  live: number;
  bombs: number;
  /** A fresh bomb's life in beats, shortest and longest. */
  fuse: readonly [number, number];
  /** What a bomb may lose (or gain) a beat: slow ones that sit low for ages among quick ones that go from high up. */
  rates: readonly number[];
  /** Bombs in a hundred that climb to 100, and that halve. */
  climb: number;
  half: number;
  /** Every number lands on its end exactly (Easy, Normal); else the last beat falls short of a full step. */
  exact: boolean;
  /** The plate under the number says what it does each beat. Off on Expert: watch the number move. */
  plates: boolean;
  /** A bomb on its last beat burns hot (Easy only). */
  tell: boolean;
  /** The most bombs on their last beat together in the patient run. */
  stack: number;
  /** The least cuts in a hundred where the bomb nearest its end is not the next to blow. */
  traps: number;
  /** Calls in the run; the beats left on the earlier bomb as one opens; and how many beats later the other one blows. */
  calls: number;
  callAt: number;
  callGap: readonly [number, number];
}

export const BLOW_LEVELS = {
  easy: { live: 4, bombs: 26, fuse: [6, 11], rates: [1, 1, 2, 5, 10], climb: 0, half: 0, exact: true, plates: true, tell: true, stack: 2, traps: 25, calls: 7, callAt: 5, callGap: [3, 9] },
  normal: { live: 5, bombs: 32, fuse: [6, 11], rates: [1, 1, 2, 3, 6, 8, 9, 10], climb: 18, half: 0, exact: true, plates: true, tell: false, stack: 2, traps: 32, calls: 8, callAt: 4, callGap: [2, 5] },
  hard: { live: 6, bombs: 38, fuse: [6, 12], rates: [1, 1, 1, 2, 3, 7, 9, 11, 12, 13], climb: 22, half: 14, exact: false, plates: true, tell: false, stack: 3, traps: 22, calls: 9, callAt: 4, callGap: [1, 4] },
  expert: { live: 6, bombs: 40, fuse: [5, 12], rates: [1, 1, 1, 2, 3, 7, 9, 11, 12, 13, 14], climb: 25, half: 20, exact: false, plates: false, tell: false, stack: 3, traps: 22, calls: 9, callAt: 4, callGap: [1, 2] },
} as const satisfies Record<string, BlowLevel>;

export type BlowLevelName = keyof typeof BLOW_LEVELS;
export const BLOW_LEVEL_NAMES = Object.keys(BLOW_LEVELS) as BlowLevelName[];
