/**
 * Heave (push)'s levels beyond Normal (the Pattern overhaul, stage 3, 16 Nov 2026; docs/design/difficulty/README.md).
 * Plain data only: the phone reads it to draw the level selector and to know whether the stuck hint is on; the bank
 * build (scripts/push-levels-bank.ts) reads it to build and prove each level's warehouses; the deal
 * (depth4/deal.server.ts → pushLevels.server.ts) draws a level's board from that bank by the room seed.
 *
 * Normal (no entry) is today's game: the depth-batch-4 bank (pushD4Bank.server.ts), five crates, 18–27 pushes, a gold
 * crate, 120 s, full speed by 45 s; it gets the stuck hint (PUSH_NORMAL_STUCK_HINT below), which is display only.
 *
 * Levers, one per setting (every level keeps the 9 × 9 warehouse, so every board fits as Normal's does: ≈ 39 px a cell
 * on a 375 px phone, the size Normal has always had):
 *   crates        how many crates (and marks);
 *   pushes        the board's minimum push count, proved by the bank's backward search (its depth IS the minimum);
 *   innerWalls    how many wall squares are dropped inside the outer wall (more walls = a tighter warehouse with
 *                 fewer ways round, and a search small enough to reach deep minimums);
 *   perCrate      every crate is pushed at least this many times in the stored minimum solution (no scenery crates);
 *   detour        somewhere in the stored minimum solution a crate is pushed away from the mark it ends on (never a
 *                 straight shove);
 *   stuckHint     the deadlock hint: a crate pushed onto a square from which it can never reach a mark tints and
 *                 plays push.stuck (display only; never changes a move, a push or the grade);
 *   speedFullByS  speed points full when the warehouse is cleared within this many seconds of play (Normal: 45);
 *   timeLimitMs   the round's clock (every level 120 s, Heave's own clock).
 *
 * Heave counts any push sequence that homes every crate, so it is not a one-answer game; each board's minimum is
 * proved instead (pattern-overhaul-push-levels-check re-solves every bank board forwards and matches its minimum).
 */
import type { GameLevels } from "../gameLevels";

export type PushLevelSettings = {
  crates: number;
  pushes: { min: number; max: number };
  innerWalls: { min: number; max: number };
  perCrate: number;
  detour: boolean;
  stuckHint: boolean;
  speedFullByS: number;
  timeLimitMs: number;
};

/** Normal (today's deal, no entry) shows the stuck hint too (Joe's spec, 16 Nov 2026; display only, no stamp). */
export const PUSH_NORMAL_STUCK_HINT = true;

const OPEN = { open: "any push sequence that homes every crate counts; the minimum is proved by solver" } as const;

export const LEVELS_PUSH: GameLevels<PushLevelSettings> = {
  levels: {
    // Easy: three crates, 8–14 pushes, an open warehouse, no detour asked for, the stuck hint on.
    easy: {
      settings: {
        crates: 3,
        pushes: { min: 8, max: 14 },
        innerWalls: { min: 4, max: 9 },
        perCrate: 2,
        detour: false,
        stuckHint: true,
        speedFullByS: 30,
        timeLimitMs: 120_000,
      },
      oneSolution: OPEN,
    },
    // Hard: Normal's five crates, 25–32 pushes, the detour kept, no stuck hint.
    // D4 (22 Nov 2026; the spec's Heave row): the crates climb 3, 5, 6, 7 (Hard today showed Normal's five), the push
    // minimum rising behind them, between tighter walls. Hard full speed by 61 s, set from the elite's finishes under
    // the human limits (at Normal's 45 s the elite reached 200 on 1 % of six-crate boards).
    hard: {
      settings: {
        crates: 6,
        pushes: { min: 28, max: 36 },
        innerWalls: { min: 6, max: 12 },
        perCrate: 3,
        detour: true,
        stuckHint: false,
        speedFullByS: 61,
        timeLimitMs: 120_000,
      },
      oneSolution: OPEN,
    },
    // Expert: six crates, 30–40 pushes, the detour kept, no stuck hint. D4: seven crates, 38–48 pushes, full speed by
    // 81 s (the elite's finishes under the human limits over the whole bank: a third at 200).
    expert: {
      settings: {
        crates: 7,
        pushes: { min: 38, max: 48 },
        innerWalls: { min: 8, max: 14 },
        perCrate: 3,
        detour: true,
        stuckHint: false,
        speedFullByS: 81,
        timeLimitMs: 120_000,
      },
      oneSolution: OPEN,
    },
  },
};

/**
 * pushRev 5 (22 Dec 2026, docs/gameplay/games/push.md; the crates are agreed, every other number a trial): plates and
 * shutters. A section across the wall holds `far` marks and `farCrates` crates to start with, so the rest must come through
 * a shutter; Expert's loading bay holds one more mark behind a second shutter. Boards: scripts/push-plate-bank.ts.
 */
export interface PushPlateLevel {
  crates: number;
  /** Marks across the main shutter, and the crates already there. */
  far: number;
  farCrates: number;
  /** Marks in Expert's bay, reached only through the second shutter. */
  bay: number;
  pushes: readonly [number, number];
  /** Par's route opens the first shutter between these pushes, and parks a first crate within this time at PUSH_PLATE_PACE. */
  openWithin?: readonly [number, number];
  homeWithinMs?: number;
  /** The gold crate has to go back to its plate. */
  twice?: true;
  bank: number;
}
export const PUSH_PLATE_LEVELS: Record<"easy" | "normal" | "hard" | "expert", PushPlateLevel> = {
  easy: { crates: 3, far: 1, farCrates: 0, bay: 0, pushes: [8, 16], bank: 100 },
  normal: { crates: 5, far: 3, farCrates: 2, bay: 0, pushes: [14, 26], openWithin: [4, 8], homeWithinMs: 20_000, bank: 120 },
  hard: { crates: 6, far: 3, farCrates: 1, bay: 0, pushes: [18, 34], twice: true, bank: 130 },
  expert: { crates: 7, far: 3, farCrates: 2, bay: 1, pushes: [20, 40], bank: 120 },
};
/**
 * The level pace (paceRev 1, 2 Jan 2027): shorter warehouses for Easy, Normal and Hard, whose boards took a good player 54, 96
 * and 133 s. Expert keeps its bank. Boards: PLATE_PACE=1 scripts/push-plate-bank.ts.
 */
export const PUSH_PACE_LEVELS: Record<"easy" | "normal" | "hard", PushPlateLevel> = {
  easy: { crates: 3, far: 1, farCrates: 0, bay: 0, pushes: [5, 7], bank: 400 },
  normal: { crates: 4, far: 2, farCrates: 1, bay: 0, pushes: [10, 14], openWithin: [3, 8], homeWithinMs: 20_000, bank: 400 },
  hard: { crates: 5, far: 3, farCrates: 1, bay: 0, pushes: [15, 20], twice: true, bank: 400 },
};
/** Full speed at every level (seconds), and the strong player it is checked against: ms to read the room, for each step, and to line up each crate. */
export const PUSH_PLATE_FULL_BY_S = 45;
export const PUSH_PLATE_PACE = { readMs: 6_000, stepMs: 180, lineUpMs: 700 } as const;
/**
 * pushRev 6 (26 Dec 2026, puzzlesB.ts): the same proved boards with a tap to walk, so a shorter clock (seconds; every
 * number but Normal's agreed 90 a trial). PUSH_WALK_PACE is the ordinary person the clock is checked against
 * (scripts/push-walk-check.ts): ms to read the room, for each tapped walk, each push and each new line of pushes.
 */
export const PUSH_WALK_CLOCK_S: Record<"easy" | "normal" | "hard" | "expert", number> = { easy: 75, normal: 90, hard: 100, expert: 110 };
export const PUSH_WALK_PACE = { readMs: 8_000, walkMs: 700, pushMs: 350, lineUpMs: 1_300 } as const;
