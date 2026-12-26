/**
 * Pipeline's levels beyond Normal (the Pattern overhaul, stage 3, 15 Nov 2026; docs/design/difficulty/README.md).
 * Plain data only: the phone reads it to draw the level selector, the server's deal (logic.server.ts
 * `generatePipesLevel`) reads the settings. Normal has no entry (the framework has none for Normal): today's 7 × 7
 * board, at least 80 % of its tiles dealt turned, leaks shown, pipesRev 5, and since 16 Nov 2026 exactly one solution
 * (a board with two layouts, about 4 %, is dealt again: logic.server.ts `withPipesOneLayout`; proved by the same check,
 * scripts/pattern-overhaul-pipes-levels-check.ts section 2b). Every level keeps the game's 120 s clock and its par (the
 * fewest turns either way to the stored solution, counted by the deal's pipesRev 5 layer, as on Normal); full speed by
 * 60 s except Expert's 90 s.
 *
 * Every level board is proved to have exactly one solution when it is dealt: the person-like solver
 * (`deducePipes`, pipesSolve.server.ts: matching sides, no loops, no sealed-off group, never a guess) must fix every
 * tile, which also proves Expert is humanly solvable. The proof check deals every level and re-proves each board with
 * a second, searching solver (`countPipesSolutions`, stopping at 2): 60 boards a level at quick depth, 400 a level at
 * CHECKS_FULL=1 (the deal is live, so "all" is a larger sample). scripts/pipes-human.ts plays them as a person would.
 */
import type { GameLevels } from "../gameLevels";

export type PipesLevelSettings = {
  /** Board width in tiles (the grid rule: never more than 8 across, so a 375 px phone keeps tiles of about 44 px). */
  cols: number;
  /** Board height in tiles (Expert grows downwards instead of wider). */
  rows: number;
  /**
   * The share of the board's tiles dealt turned away from the solution. `exact`: exactly that share (rounded) is
   * turned and the rest dealt already right (Easy); otherwise at least that share (as Normal's 80 %: every tile is
   * turned, and boards with too many cross tiles, which look the same every way, are dealt again).
   */
  scrambled: number;
  exact?: boolean;
  /** False hides the live spill marks at the network's open ends during play (Expert); the reveal still shows them. */
  leaks: boolean;
  /**
   * Seconds of play by which a finish earns full speed points (patternRules.ts `patternFullByS`); left out, the game's
   * 60 s. Expert's is 90 s (Joe, 16 Nov 2026): 88 tiles take a strong person longer than 60 s to reason out.
   */
  speedFullByS?: number;
};

const PROOF = { proof: "scripts/pattern-overhaul-pipes-levels-check.ts" };

export const LEVELS_PIPES: GameLevels<PipesLevelSettings> = {
  levels: {
    // Easy: a small 5 × 5 board (25 tiles), 60 % dealt turned (15 tiles; the other 10 already right), leaks shown.
    easy: { settings: { cols: 5, rows: 5, scrambled: 0.6, exact: true, leaks: true }, oneSolution: PROOF },
    // Hard: 8 × 8 (64 tiles, about 44 px each on a 375 px phone), at least 90 % turned, leaks shown; its own speed line
    // (D4, 22 Nov 2026: set from the elite's finishes under the human limits, so the best player reaches 200 less often
    // than on Normal and more often than on Expert).
    hard: { settings: { cols: 8, rows: 8, scrambled: 0.9, leaks: true, speedFullByS: 70 }, oneSolution: PROOF },
    // Expert: 8 across × 11 down (88 tiles, more than a 9 × 9's 81; 9 across would be 39 px tiles on a 375 px phone),
    // at least 95 % turned, leaks hidden during play, its own speed line (D4; 90 s before, which the elite never met).
    expert: { settings: { cols: 8, rows: 11, scrambled: 0.95, leaks: false, speedFullByS: 96 }, oneSolution: PROOF },
  },
};

/**
 * pipesRev 6 (22 Dec 2026, docs/gameplay/games/pipes.md; every number a trial): the water's pace and each level's shape.
 * `trunk` is the longest run from the source, in pipes. `fullByS` is the fill time that earns full speed. It is set so
 * the pace in PIPES_PACE earns it by opening the valve while still turning, and misses it by turning everything first;
 * every bank board (scripts/pipeline-valve-bank.ts) is kept only if that holds on it.
 */
export type PipesValveLevel = "easy" | "normal" | "hard" | "expert";
export interface PipesValveSettings {
  cols: number;
  rows: number;
  layerMs: number;
  drainMs: number;
  /** The least share of the tiles dealt turned (Easy: exactly this share). */
  scrambled: number;
  exact?: true;
  trunk?: { min: number; max: number };
  /** Branches off the trunk: the fewest, how many different depths their ends are at, and the tallest. */
  branches?: { min: number; ends: number; tallest: number };
  fullByS: number;
  bank: number;
}
export const PIPES_VALVE_LEVELS: Record<PipesValveLevel, PipesValveSettings> = {
  easy: { cols: 5, rows: 5, layerMs: 2_000, drainMs: 1_000, scrambled: 0.6, exact: true, fullByS: 24, bank: 160 },
  normal: { cols: 7, rows: 7, layerMs: 1_000, drainMs: 3_000, scrambled: 0.8, fullByS: 52, bank: 240 },
  hard: { cols: 8, rows: 8, layerMs: 1_000, drainMs: 3_000, scrambled: 0.9, trunk: { min: 16, max: 24 }, branches: { min: 4, ends: 4, tallest: 12 }, fullByS: 72, bank: 160 },
  expert: { cols: 8, rows: 11, layerMs: 1_000, drainMs: 3_000, scrambled: 0.9, trunk: { min: 28, max: 36 }, branches: { min: 8, ends: 1, tallest: 5 }, fullByS: 98, bank: 120 },
};
/**
 * pipesRev 7 (26 Dec 2026, puzzlesB.ts; Joe: the water opens by itself at 35 s, every other number a trial): smaller boards
 * on shorter clocks. `fullByS` lies between the paced player's own opening and waiting for the water, on every bank board
 * (scripts/pipeline-auto-bank.ts), so opening early is worth points. `slowMs` a tile is a slower person who waits for the
 * water and still fills the board before the buzzer, whatever spills on the way.
 */
export interface PipesAutoSettings extends PipesValveSettings {
  timeLimitS: number;
  slowMs: number;
}
export const PIPES_AUTO = { openMs: 35_000, restMs: 2_000, spillTurns: 4 } as const;
export const PIPES_AUTO_LEVELS: Record<PipesValveLevel, PipesAutoSettings> = {
  easy: { cols: 5, rows: 5, layerMs: 2_000, drainMs: 1_000, scrambled: 0.6, exact: true, fullByS: 26, bank: 160, timeLimitS: 75, slowMs: 3_000 },
  normal: { cols: 6, rows: 6, layerMs: 1_500, drainMs: 3_000, scrambled: 0.8, fullByS: 42, bank: 240, timeLimitS: 75, slowMs: 1_800 },
  hard: { cols: 7, rows: 7, layerMs: 1_500, drainMs: 3_000, scrambled: 0.9, trunk: { min: 14, max: 20 }, branches: { min: 3, ends: 3, tallest: 10 }, fullByS: 56, bank: 160, timeLimitS: 90, slowMs: 1_500 },
  expert: { cols: 7, rows: 9, layerMs: 1_500, drainMs: 3_000, scrambled: 0.9, trunk: { min: 24, max: 32 }, branches: { min: 6, ends: 1, tallest: 5 }, fullByS: 74, bank: 120, timeLimitS: 110, slowMs: 1_300 },
};
/** The strong player the full-speed times are set for: ms to see and turn a tile, for each quarter turn after the first, and the margin left before the water. */
export const PIPES_PACE = { tileMs: 1_000, extraTurnMs: 150, marginMs: 500 } as const;
