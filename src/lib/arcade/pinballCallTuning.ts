/**
 * Pinball pinRev 11's Trial numbers (docs/gameplay/games/pinball.md; docs/arcade-standard/pinball.md "pinRev 11"), in
 * one place for Joe's tuning. Plain data: the rules that read it are pinballCalls.ts. A changed number is a new stamp once
 * rounds have been dealt on it.
 */

export interface PinCallLv {
  /** Balls, the seconds after a launch a drained ball comes back free, gravity and multiball's seconds. */
  balls: number;
  saveS: number;
  gravityPct: number;
  multiS: number;
  /** The flippers' length, px (pinRev 9's). */
  flipLen: number;
  /** Seconds of play a ramp combination waits for its second ramp. */
  comboS: number;
}

export const PIN_CALL_LEVELS: Readonly<Record<"easy" | "normal" | "hard" | "expert", PinCallLv>> = {
  easy: { balls: 4, saveS: 10, gravityPct: 100, multiS: 20, flipLen: 62, comboS: 15 },
  normal: { balls: 3, saveS: 5, gravityPct: 100, multiS: 20, flipLen: 56, comboS: 12 },
  hard: { balls: 3, saveS: 0, gravityPct: 110, multiS: 20, flipLen: 52, comboS: 9 },
  expert: { balls: 2, saveS: 0, gravityPct: 115, multiS: 20, flipLen: 50, comboS: 7 },
};

export const PIN_CALL_TUNING = {
  /** The second flipper pressed this many ticks after the first still makes the launch uncalled. */
  bothTicks: 6,
  /** Bumper hits, slingshot hits and spins that make a point of the general table, and a locked ball's points. */
  bumpsAPoint: 2,
  slingsAPoint: 2,
  spinsAPoint: 4,
  lockPoints: 4,
  /** The most any one of those four can pay, so no one toy fills the general table. */
  tableEach: 14,
  letter: 5,
  drop: 5,
  skill: 5,
  calledRamp: 10,
  combination: 15,
  multiball: 15,
  /** The first jackpot, then each one after it. */
  jackpotFirst: 5,
  jackpotNext: 10,
} as const;

/** The parts' maximums: agreed (docs/gameplay/games/pinball.md), 200 in all. */
export const PIN_CALL_MAX = { table: 40, letters: 25, drops: 20, skills: 15, called: 30, combinations: 30, multiball: 15, jackpots: 25 } as const;

/* ============ pinRev 14 (the build, 2 Jan 2027; docs/arcade-standard/pinball.md "pinRev 14") ============ */

/** pinRev 14's levels: the table slope and flippers of Normal and Hard are pinRev 11's, the rest its own. */
export const PIN_BUILD_LEVELS: Readonly<Record<"easy" | "normal" | "hard" | "expert", PinCallLv>> = {
  easy: { balls: 3, saveS: 7, gravityPct: 100, multiS: 30, flipLen: 57, comboS: 16 },
  normal: { balls: 3, saveS: 5, gravityPct: 100, multiS: 30, flipLen: 56, comboS: 15 },
  hard: { balls: 3, saveS: 3, gravityPct: 107, multiS: 30, flipLen: 53, comboS: 13 },
  expert: { balls: 3, saveS: 2, gravityPct: 107, multiS: 30, flipLen: 52, comboS: 9 },
};

/** pinRev 14's points: less for what the ball hits by itself, more for starting multiball and for keeping the ball. */
export const PIN_BUILD_TUNING = {
  ...PIN_CALL_TUNING,
  lockPoints: 4,
  tableEach: 10,
  letter: 4,
  calledRamp: 5,
  /** The first combination made, either way, then the other way. */
  combinations: [10, 5],
  multiball: 25,
  /** One jackpot is the whole goal. */
  jackpots: [15],
} as const;

/** The ball bonus when the run ends: no ball lost, one lost, two lost. Three pay none. */
export const PIN_BUILD_KEPT = [45, 40, 15] as const;

export const PIN_BUILD_MAX = { table: 30, letters: 20, drops: 20, skills: 15, called: 15, combinations: 15, multiball: 25, jackpots: 15 } as const;
