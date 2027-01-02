/**
 * The level registry (phase 2 step 4, 15 Nov 2026; docs/design/difficulty/README.md): which levels each game offers
 * and its settings per level. Shared and light (the phone reads it to draw the level selector; the server to deal),
 * so keep each entry to plain data: no imports of game code.
 *
 * A game with no entry offers Normal only, and Normal is exactly today's game. A family session adds a game's levels
 * by adding ONE entry here:
 *
 *   tents: {
 *     levels: {
 *       easy: { settings: { colours: 3, reef: 75, every: 10, trail: 2, banksFull: 8, coreFull: 50, speedFullLeft: 1800 } },
 *       hard: { settings: { colours: 5, reef: 110, every: 5, trail: 1, banksFull: 20, coreFull: 110, speedFullLeft: 1800 } },
 *     },
 *   },
 *
 * then reading the level in its generator (GenerateContext `level`, or `gameLevelSettings(type, level)`), stamping
 * anything its grader or stage must know on the dealt puzzle (the deal adds `level` itself), and grading from the
 * stored puzzle (`puzzleLevel(puzzle)`), so older stamps grade exactly as before. A level's clock is the puzzle's own
 * `timeLimitMs` when the generator sets one; difficulty-check fails on any clock over 120 s at any level.
 *
 * `oneSolution` is required for every puzzle (non-arcade) game's non-Normal level: the check that proves the level's
 * boards have exactly one solution (a script that exists and runs in CI), or `{ open: "<why>" }` for a game whose
 * answers are open by design (word finds, reaction games). difficulty-check enforces it.
 */
import { FR_LEVELS } from "@/lib/arcade/flipRaceLevels";
import { CROSS_CARGO_LEVELS } from "@/lib/arcade/crossCargoTuning";
import { RALLY_BUILD_LEVELS } from "@/lib/arcade/rallyAttackTuning";
import { PIN_BUILD_LEVELS } from "@/lib/arcade/pinballCallTuning";
import { FUSION19_LEVELS } from "@/lib/arcade/burstFusionTuning";
import { FLEET20_LEVELS } from "@/lib/arcade/wavefrontFleetTuning";
import { checkOverride } from "@/lib/checkOverride";
import type { PuzzleType } from "@/lib/duel/types";
import { LOGIC_GAME_LEVELS } from "@/lib/duel/logicOverhaul2Levels";

import { LEVELS, NORMAL, type Level } from "./levels";
import { PATTERN_LEVELS } from "./pattern";

/** The Logic overhaul's level proof (session 1): every level board of its seven games. */
const LOGIC1_PROOF = "scripts/logic-1-levels-check.tsx";
import { WORD_LEVELS } from "./word";
import { CUPS_LEVELS } from "@/lib/duel/cupsLevels";
import { CODEBREAKER_PACE_LEVELS } from "@/lib/duel/puzzlesB/codebreakerLevels";
import { BLUEPRINT_KEPT_LEVELS } from "@/lib/duel/puzzlesB/blueprint";
import { UNTANGLE_PACE_LEVELS } from "@/lib/duel/untangleLevels";
import { SCAN_LEVELS, TALLY_LEVELS } from "./attentionLevels.data";
import { BOMB_PACE2_LEVELS } from "@/lib/duel/attentionPlay/bombDefusal";
import { COMMON_GROUND_PACE2_LEVELS } from "@/lib/duel/attentionPlay/commonGround";
import { MAZE_PLAY_LEVELS } from "@/lib/duel/attentionPlay/labyrinth";
import { PAIR_PLAY_LEVELS } from "@/lib/duel/attentionPlay/matchmaker";
import { SPOT_PLAY_LEVELS } from "@/lib/duel/attentionPlay/doubleTake";

/** The check proving every Attention level (one answer, legibility, clocks, the human-like Expert solver). */
const groundSettings = (l: "easy" | "hard" | "expert") => {
  const { order, goal, fullByS } = COMMON_GROUND_PACE2_LEVELS[l];
  return { order, fullAt: goal, fullByS };
};
const ATTENTION_PROOF = "scripts/attention-levels-check.ts";
const BALLTRACK_OPEN = { open: "Every deal is proved solvable at exactly its par by brute force (balltrack-logic-check); a single answer only is not claimed." } as const;
import { SPRINT_LEVELS } from "@/lib/duel/sprintLevels";
import { LANDING_PACE2_SPECS } from "@/lib/arcade/landing";
import { ONE_MATCH_LEVEL_SPECS, ONE_MATCH_PACE_BURN } from "@/lib/arcade/onematch";
import { TIGHT_FIT_PACE_SPECS } from "@/lib/arcade/tightfit";
import { ASCEND_LEVELS, BONK_LEVELS, CHAIN_LEVELS, FLASH_LEVELS, PULL_LEVELS, TENFALL_LEVELS } from "./speedLevels";
import { SNAP_LEVELS } from "@/lib/duel/snapLevels";
import { STORM_THREE_V4 } from "@/lib/arcade/stormLevels";
import { PAST_LEVELS_V3 } from "@/lib/arcade/pastlivesLevels";
import { VOLLEY_LEVELS } from "@/lib/arcade/senderVolleyLevels";
import { CB4_LEVELS } from "@/lib/arcade/chargebankLevels";
import { CIRCUIT_LEVELS_V3 } from "@/lib/arcade/circuitLevels";
import { TRUE_COLOURS_LEVEL_RULES } from "@/lib/duel/trueColours";
import { GOLDRUSH4_LEVELS_PLAIN } from "./goldrushLevels.data";
import { TOUCHDOWN2_LEVELS_PLAIN } from "./touchdownLevels.data";
import { BLOW_LEVELS } from "@/lib/duel/blowFirstLevels";
import { STAMPEDE_LEVELS } from "@/lib/arcade/stampedeLevels";
import { FLAIL_THROW_PLAIN, SWALLOW_LEVELS_PLAIN } from "./spaceLevels.data";
import { DIVIDE_LEVELS_V3 } from "@/lib/arcade/divide3Levels";
import { HITME_LEVELS_V3 } from "@/lib/arcade/hitmeLevels";
import { ROUNDER_LEVELS } from "@/lib/arcade/allrounderLevels";
import { ONEBOLT3_LEVELS } from "@/lib/arcade/oneboltLevels";
import { SONG17_LEVELS } from "@/lib/arcade/beatSongTuning";
import { SVR_LEVELS_8 } from "@/lib/arcade/swerveRaceLevels";
import { GR_LEVELS } from "@/lib/arcade/grapplerLevels";
import { BLOCKFALL7_LEVELS, BREAKER18_LEVELS, HOVER_SKIM_LEVELS_V18 } from "@/lib/arcade/retroLevels";
import { METEOR_RUSH_LEVELS } from "@/lib/arcade/meteorRushTuning";

/** How a level's boards are proven to have exactly one solution. */
export type OneSolutionProof = { proof: string } | { open: string };

export interface LevelEntry<S = Record<string, unknown>> {
  /** The game's own settings for this level (sizes, counts, speeds…), read by its generator. */
  settings: S;
  /** Required for puzzle games (difficulty-check); arcade games may leave it out. */
  oneSolution?: OneSolutionProof;
}

export interface GameLevels<S = Record<string, unknown>> {
  /** The levels beyond Normal. Normal is always offered and is today's game (no entry). */
  levels: Partial<Record<Exclude<Level, "normal">, LevelEntry<S>>>;
}

/**
 * Every game's levels beyond Normal. A game with no entry offers Normal only. The Word games' entries (the Word
 * overhaul, stage 3, 15 Nov 2026) live one file a game in ./word.
 */
export const GAME_LEVELS: Partial<Record<PuzzleType, GameLevels>> = {
  /*
   * The Logic overhaul, session 1 (15 Nov 2026; docs/design/game-reviews/logic.md, the levels Joe agreed). Every
   * level's boards are proven by scripts/logic-1-levels-check.ts (exactly one solution, or for the move games the
   * exact minimum by search); the levers are listed beside each game's settings. Every clock is at most 120 s.
   */
  // Box Six. Levers: givens (fewer = harder), the deduction a board needs (`steps`: "singles" = naked and hidden
  // singles only; "advanced" = needs a pair, pointing or box-line step, at least `minAdvanced` times), clashes shown live or on Check,
  // used-up digits hidden from the keypad (Easy), the clock.
  sudoku: {
    levels: {
      easy: { settings: { givens: [24, 26], steps: "singles", clashes: "live", hideUsed: true, timeMs: 90_000 }, oneSolution: { proof: LOGIC1_PROOF } },
      hard: { settings: { givens: [10, 12], steps: "advanced", minAdvanced: 1, clashes: "live", hideUsed: false, timeMs: 90_000, fullByS: 44 }, oneSolution: { proof: LOGIC1_PROOF } },
      expert: { settings: { givens: [8, 9], steps: "advanced", minAdvanced: 3, clashes: "check", hideUsed: false, timeMs: 75_000, fullByS: 51 }, oneSolution: { proof: LOGIC1_PROOF } },
    },
  },
  // Polypotions. Levers: flasks, colours, layers a flask holds, empty flasks, the exact minimum's band, hidden layers
  // (only the top colour of each flask shows until it is uncovered), the clock; the pour allowance stays min + 6.
  tubes: {
    levels: {
      easy: { settings: { flasks: 6, colours: 4, capacity: 4, minMoves: [8, 12], hidden: false, timeMs: 90_000 }, oneSolution: { proof: LOGIC1_PROOF } },
      // D4 (22 Nov 2026): Hard is Expert's rack of twelve flasks and ten colours with every layer on show, on 90 s.
      hard: { settings: { flasks: 12, colours: 10, capacity: 6, minMoves: [28, 38], hidden: false, timeMs: 90_000, fullByS: 40 }, oneSolution: { proof: LOGIC1_PROOF } },
      expert: { settings: { flasks: 12, colours: 10, capacity: 6, minMoves: [28, 38], hidden: true, timeMs: 120_000, fullByS: 62 }, oneSolution: { proof: LOGIC1_PROOF } },
    },
  },
  // Hanoi. Levers: posts (fixed per level), rings, the exact minimum's band, the clock.
  tower: {
    levels: {
      easy: { settings: { pegs: 4, discs: 7, minMoves: [10, 18], timeMs: 90_000 }, oneSolution: { proof: LOGIC1_PROOF } },
      // D4 (22 Nov 2026): the rings climb every level (7, 9, 10, 12), each minimum about half again the one below.
      hard: { settings: { pegs: 3, discs: 10, minMoves: [40, 55], timeMs: 90_000, fullByS: 43 }, oneSolution: { proof: LOGIC1_PROOF } },
      expert: { settings: { pegs: 3, discs: 12, minMoves: [70, 90], timeMs: 120_000, fullByS: 66 }, oneSolution: { proof: LOGIC1_PROOF } },
    },
  },
  // Safe Cracker. Levers: dials, the dial range, clues on the card, the clue kinds and their weights, tries, the clock.
  safe: {
    levels: {
      // D4 (22 Nov 2026): a dial every level (3, 4, 5, 6) and the tries shrinking (3, 3, 2, 1). Easy four simple clues;
      // Hard five dials of 0–15, seven clues, two tries, 90 s; Expert six dials of 0–15, nine clues and one try (six of
      // 0–20 could not be built: no card in 110 s). Hard and Expert from their banks.
      easy: { settings: { dials: 3, max: 9, clues: 4, kinds: "simple", tries: 3, timeMs: 75_000 }, oneSolution: { proof: LOGIC1_PROOF } },
      hard: { settings: { dials: 5, max: 15, clues: 7, kinds: "number", tries: 2, timeMs: 90_000, fullByS: 37 }, oneSolution: { proof: LOGIC1_PROOF } },
      expert: { settings: { dials: 6, max: 15, clues: 9, kinds: "number", tries: 1, timeMs: 105_000, fullByS: 52 }, oneSolution: { proof: LOGIC1_PROOF } },
    },
  },
  // Mosaic. Levers: columns × rows (grown downwards, so squares stay tappable at 375 px), how full the picture is,
  // the reasoning a board needs ("line" = each line solvable from its own clue and what is already known; "two" =
  // needs two lines together at least once), lines locking once right (Easy), the clock.
  nonogram: {
    levels: {
      // D4 (22 Nov 2026): Easy a 5 × 5 picture; Expert two lines read together at least three times, on 100 s; Hard and
      // Expert their own speed lines, from the elite's finishes under the human limits.
      easy: { settings: { cols: 5, rows: 5, fill: [0.5, 0.7], logic: "line", lockLines: true, timeMs: 90_000 }, oneSolution: { proof: LOGIC1_PROOF } },
      hard: { settings: { cols: 9, rows: 11, fill: [0.5, 0.65], logic: "line", lockLines: false, timeMs: 120_000, fullByS: 60 }, oneSolution: { proof: LOGIC1_PROOF } },
      expert: { settings: { cols: 9, rows: 14, fill: [0.5, 0.6], logic: "two", minProbes: 3, lockLines: false, timeMs: 100_000, fullByS: 65 }, oneSolution: { proof: LOGIC1_PROOF } },
    },
  },
  // Colour Flood. Levers: blob smoothing, columns × rows (grown downwards past 14 wide), colours, the exact minimum (par) band,
  // blocked squares (never flooded, never counted), the clock; the move allowance stays par + 6.
  flood: {
    levels: {
      easy: { settings: { smooth: 2, cols: 10, rows: 10, colours: 4, par: [6, 8], blocked: 0, spare: 8, timeMs: 60_000 }, oneSolution: { proof: LOGIC1_PROOF } },
      // D4 (22 Nov 2026): the boards kept; each level's own speed line, set from the elite's finishes under the human limits.
      hard: { settings: { smooth: 1, cols: 12, rows: 17, colours: 6, par: [14, 18], blocked: 0, spare: 4, timeMs: 60_000, fullByS: 22 }, oneSolution: { proof: LOGIC1_PROOF } },
      expert: { settings: { smooth: 2, cols: 14, rows: 24, colours: 6, par: [18, 22], blocked: 14, spare: 3, timeMs: 75_000, fullByS: 34 }, oneSolution: { proof: LOGIC1_PROOF } },
    },
  },
  // Minefield (an arcade-run Logic game). The lever: mines on the board (9, 16, 26, 40), the free opening shrinking as it
  // climbs, the solver steps a board needs (never a guess), the run's length. Each level is its own revision (D4,
  // 22 Nov 2026: Hard minesRev 6, Expert minesRev 7 back on Normal's 10 × 16; Joe's answer of 20 Nov), a display copy
  // of minesweeper.ts's geometry.
  minesweeper: {
    levels: {
      easy: { settings: { cols: 8, rows: 12, mines: 11, opening: [25, 40], seconds: 65 }, oneSolution: { proof: LOGIC1_PROOF } },
      hard: { settings: { cols: 10, rows: 16, mines: 26, opening: [12, 24], seconds: 95 }, oneSolution: { proof: LOGIC1_PROOF } },
      expert: { settings: { cols: 10, rows: 16, mines: 35, opening: [6, 12], seconds: 110 }, oneSolution: { proof: LOGIC1_PROOF } },
    },
  },
  // Logic overhaul 2 (15–16 Nov 2026): Tents and Trees, Shikaku, Lamplighter, Trail, Loopline, Regions, Island Link.
  ...(LOGIC_GAME_LEVELS as unknown as Partial<Record<PuzzleType, GameLevels>>),
  // Operator (operatorGaps.server.ts generateOperatorLevel): four equations per level, any true fill counts; every
  // line has a true fill the person-like search finds (scripts/number-levels-equation-pyramid-check.ts). Normal is today's.
  // Hard and Expert have shorter clocks (Joe, 16 Nov 2026): 85 s and 78 s, full speed points within 40 s.
  equation: {
    levels: {
      easy: {
        settings: {
          tries: 3,
          lines: [
            { count: 3, lo: 2, hi: 9, numberGaps: 0, signGaps: 1, decoys: 0, signs: "+-×", maxAnswers: 1 },
            { count: 3, lo: 2, hi: 9, numberGaps: 1, signGaps: 0, decoys: 2, signs: "+-×", maxAnswers: 2 },
            { count: 4, lo: 2, hi: 9, numberGaps: 1, signGaps: 1, decoys: 2, signs: "+-×", distinct: 2, maxAnswers: 3 },
            { count: 4, lo: 2, hi: 9, numberGaps: 1, signGaps: 1, decoys: 2, signs: "+-×", need: "×", distinct: 2, maxAnswers: 3 },
          ],
        },
        oneSolution: { open: "any true fill counts; every equation is proved to have one by scripts/number-levels-equation-pyramid-check.ts" },
      },
      hard: {
        settings: {
          tries: 3,
          clockS: 85,
          fullByS: 40,
          lines: [
            { count: 4, lo: 2, hi: 25, numberGaps: 0, signGaps: 3, decoys: 0, signs: "+-×", distinct: 2, maxAnswers: 1 },
            { count: 4, lo: 2, hi: 25, numberGaps: 4, signGaps: 0, decoys: 2, signs: "+-×", distinct: 2, maxAnswers: 3 },
            { count: 5, lo: 2, hi: 25, numberGaps: 3, signGaps: 2, decoys: 2, signs: "+-×÷", distinct: 2, maxAnswers: 3 },
            { count: 5, lo: 2, hi: 25, numberGaps: 2, signGaps: 4, decoys: 2, signs: "+-×÷", need: "×÷", distinct: 3, maxAnswers: 3 },
          ],
        },
        oneSolution: { open: "any true fill counts; every equation is proved to have one by scripts/number-levels-equation-pyramid-check.ts" },
      },
      // D2 (22 Nov 2026): every sign open on every equation, five numbers a line, more numbers to place line by line.
      expert: {
        settings: {
          tries: 2,
          clockS: 78,
          fullByS: 47,
          lines: [
            { count: 5, lo: 2, hi: 30, numberGaps: 1, signGaps: 4, decoys: 2, signs: "+-×÷", distinct: 2, maxAnswers: 3 },
            { count: 5, lo: 2, hi: 30, numberGaps: 2, signGaps: 4, decoys: 2, signs: "+-×÷", distinct: 2, maxAnswers: 3 },
            { count: 5, lo: 2, hi: 30, numberGaps: 2, signGaps: 4, decoys: 3, signs: "+-×÷", need: "÷", distinct: 3, maxAnswers: 3 },
            { count: 5, lo: 2, hi: 30, numberGaps: 3, signGaps: 4, decoys: 3, signs: "+-×÷", need: "×÷", distinct: 3, maxAnswers: 3 },
          ],
        },
        oneSolution: { open: "any true fill counts; every equation is proved to have one by scripts/number-levels-equation-pyramid-check.ts" },
      },
    },
  },
  // Integer Pyramid (numberPyramidLevels.ts): each level's four rising boards from its own bank, every board proved to
  // have exactly one tray assignment (decoys included) and completed by the person-like solver. Normal is today's bank.
  numpyramid: {
    levels: {
      // D2 (22 Nov 2026): three small pyramids, the first of three rows, no decoys in the tray.
      easy: {
        settings: {
          stages: [
            { rows: 3, minEmpty: 2, maxEmpty: 3, bottomLo: 1, bottomHi: 9 },
            { rows: 4, minEmpty: 3, maxEmpty: 4, bottomLo: 1, bottomHi: 9 },
            { rows: 4, minEmpty: 4, maxEmpty: 5, bottomLo: 1, bottomHi: 9 },
          ],
          decoys: 0,
        },
        oneSolution: { proof: "scripts/number-levels-equation-pyramid-check.ts" },
      },
      hard: {
        settings: {
          stages: [
            { rows: 5, minEmpty: 11, maxEmpty: 12, bottomLo: 4, bottomHi: 20 },
            { rows: 5, minEmpty: 12, maxEmpty: 12, bottomLo: 4, bottomHi: 20 },
            { rows: 5, minEmpty: 12, maxEmpty: 13, bottomLo: 4, bottomHi: 20 },
            { rows: 5, minEmpty: 13, maxEmpty: 13, bottomLo: 4, bottomHi: 20 },
          ],
          decoys: 3,
          fullByS: 93,
        },
        oneSolution: { proof: "scripts/number-levels-equation-pyramid-check.ts" },
      },
      // D2: three tall pyramids, three or four stones given, the bottom row up to 30 so the upper stones run to three
      // digits, and on each a few stones only the tray can decide.
      expert: {
        settings: {
          stages: [
            { rows: 6, minEmpty: 18, maxEmpty: 18, bottomLo: 8, bottomHi: 36, minOnlyTile: 3 },
            { rows: 6, minEmpty: 18, maxEmpty: 18, bottomLo: 8, bottomHi: 36, minOnlyTile: 3 },
            { rows: 6, minEmpty: 18, maxEmpty: 18, bottomLo: 8, bottomHi: 36, minOnlyTile: 3 },
          ],
          decoys: 3,
          fullByS: 108,
        },
        oneSolution: { proof: "scripts/number-levels-equation-pyramid-check.ts" },
      },
    },
  },
  // Counterweight (balanceLevels.ts): Joe's decision of 15 Nov 2026, today's game is Hard; Normal (balanceRev 5,
  // BALANCE_NORMAL there) is gentler, Easy gentler still, Expert harder with the balance readout hidden.
  balance: {
    levels: {
      easy: {
        settings: {
          scales: [
            { loose: 2, fixed: 1, pegs: 6, unique: true, maxW: 6 },
            { loose: 2, fixed: 1, pegs: 6, unique: true },
            { loose: 3, fixed: 2, pegs: 6, unique: true },
          ],
          spare: [8, 8, 10],
        },
        oneSolution: { open: "any balanced arrangement counts; every board is proved solvable by scripts/number-levels-balance-target-check.ts" },
      },
      // D2 (22 Nov 2026, Joe's decision 10: a Hard you can see): every scale on a 10-notch beam from the first one, two
      // weights already hung on each, the readout shown; every scale balanced by the person-like solver.
      hard: {
        settings: {
          scales: [
            { loose: 2, fixed: 2, pegs: 10, unique: true },
            { loose: 3, fixed: 2, pegs: 10, unique: false },
            { loose: 4, fixed: 2, pegs: 10, unique: false },
            { loose: 5, fixed: 3, pegs: 10, unique: false },
          ],
          spare: [6, 7, 8, 9],
          person: true,
        },
        oneSolution: { open: "any balanced arrangement counts; every board is proved solvable, and solved by a person-like solver, by scripts/number-levels-balance-target-check.ts" },
      },
      expert: {
        settings: {
          scales: [
            { loose: 3, fixed: 1, pegs: 10, unique: true },
            { loose: 4, fixed: 2, pegs: 10, unique: false },
            { loose: 5, fixed: 2, pegs: 10, unique: false },
            { loose: 6, fixed: 2, pegs: 10, unique: false },
          ],
          spare: [5, 6, 6, 7],
          hide: true,
          fullByS: 86,
        },
        oneSolution: { open: "any balanced arrangement counts; every board is proved solvable, and solved by a person-like solver, by scripts/number-levels-balance-target-check.ts" },
      },
    },
  },
  // Exact (targetLevels.server.ts): any route counts; each level's target is proved by exhaustive search.
  target: {
    levels: {
      // D2 (22 Nov 2026): a two-digit target two or three of the numbers make, two large numbers on the rack.
      easy: {
        settings: { large: [2, 2], target: [20, 99], tiles: [2, 3] },
        oneSolution: { open: "any route counts; every target is proved reachable with 2 or 3 numbers by scripts/number-levels-balance-target-check.ts" },
      },
      // D2 (the spec's new mechanic, targetRounds.ts): two targets in a row, each on its own rack, rising inside the
      // round: a target to 300 from three or four numbers, then one large number and a target that needs all six; 100 s.
      hard: {
        settings: { rounds: [{ large: [1, 2], target: [101, 300], tiles: [3, 4] }, { large: [1, 1], target: [300, 999], tiles: [6, 6] }], clockS: 100, fullByS: 55 },
        oneSolution: { open: "any route counts; every target is proved reachable by its own rule (exhaustive search) by scripts/number-levels-balance-target-check.ts" },
      },
      // D2: three targets in a row: two Normal-style targets from their proved bank (each reached by the person-like
      // solver, scripts/target-round-bank.ts), then a board from the proved Expert bank (small numbers only, all six
      // needed, reached by the person-like solver); 120 s. (The spec's middle target, one large number
      // needing five or six, left the elite finishing 58 % of rounds; its own fallback is a second Normal-style one.)
      expert: {
        settings: {
          rounds: [{ normalBank: true }, { normalBank: true }, { expertBank: true }],
          clockS: 120,
          fullByS: 88,
        },
        oneSolution: { open: "any route counts; every target is proved reachable by its own rule (exhaustive search) by scripts/number-levels-balance-target-check.ts" },
      },
    },
  },
  // Brimful (measureLevels.ts): Joe's decision of 15 Nov 2026, today's game is Hard; Normal (measureRev 5,
  // MEASURE_NORMAL there) is gentler, Easy gentler still, Expert harder. Each board's minimum is proven by BFS.
  measure: {
    levels: {
      // D2 (22 Nov 2026): two jugs and the tap on three short boards.
      easy: {
        settings: {
          boards: [
            { goal: "amount", jugs: 2, tap: true, band: [2, 2] },
            { goal: "amount", jugs: 2, tap: true, band: [2, 4] },
            { goal: "amount", jugs: 2, tap: true, band: [4, 4] },
          ],
          limitFactor: 5,
        },
        oneSolution: { open: "any sequence reaching the target counts; the minimum is proven by BFS" },
      },
      // D2 (Joe's decision 10: a Hard you can see): three jugs on every board, and the tap goes half-way through.
      hard: {
        settings: {
          boards: [
            { goal: "amount", jugs: 3, tap: true, band: [4, 6] },
            { goal: "amount", jugs: 3, tap: true, band: [6, 8] },
            { goal: "amount", jugs: 3, tap: false, band: [7, 10] },
            { goal: "split", jugs: 3, tap: false, band: [10, 13] },
          ],
          limitFactor: 2.5,
          personPar: true,
          fullByS: 54,
        },
        oneSolution: { open: "any sequence reaching the target counts; the minimum is proven by BFS" },
      },
      // D2: no tap or drain on any board, the big jug full; the one-move pulse is off (measure.tsx reads the level).
      expert: {
        settings: {
          boards: [
            { goal: "amount", jugs: 3, tap: false, band: [4, 6] },
            { goal: "amount", jugs: 3, tap: false, band: [10, 13] },
            { goal: "split", jugs: 3, tap: false, band: [13, 16] },
            { goal: "split", jugs: 3, tap: false, band: [15, 18] },
          ],
          limitFactor: 1.5,
          personPar: true,
          fullByS: 72,
        },
        oneSolution: { open: "any sequence reaching the target counts; the minimum is proven by BFS" },
      },
    },
  },
  // Checkout (numberLevels.ts): Joe's decision of 15 Nov 2026, today's game is Hard; Normal (checkoutRev 4,
  // CHECKOUT_NORMAL there) is three standard boards and two shuffled, Easy three standard boards checking out on any
  // dart, Expert five strange boards with exact dart counts. Every board is proved by the exhaustive search (a route in
  // an order that never busts); Easy and Expert boards are also found by the person-like solver.
  checkout: {
    levels: {
      // D2 (22 Nov 2026): three standard boards with small targets, any dart finishes, 120 s.
      easy: {
        settings: {
          boards: [
            { wedges: "standard", finish: 2, anyRing: true, maxDarts: 3, target: [20, 50], minRoutes: 50 },
            { wedges: "standard", finish: 2, anyRing: true, maxDarts: 3, target: [40, 80], minRoutes: 50 },
            { wedges: "standard", finish: 2, anyRing: true, maxDarts: 3, target: [100, 120], minRoutes: 50 },
          ],
          person: true,
          clockS: 120,
        },
        oneSolution: { open: "any dart sequence reaching the target on the finishing ring counts; every level board is proved to have a checkout by scripts/number-levels-checkout-kakuro-check.ts" },
      },
      // D2 (Joe's decision 10: a Hard you can see): odd numbers round the board from the first one; the old game's
      // strange boards after it; every board found by the person-like solver.
      hard: {
        settings: {
          boards: [
            { wedges: "uneven", finish: 2, maxDarts: 3, target: [120, 200], notGreedy: true },
            { wedges: "shuffled", finish: 2, maxDarts: 3, target: [100, 160], minRoutes: 50 },
            { wedges: "uneven", finish: 3, quad: true, maxDarts: 3, target: [200, 400], notGreedy: true },
            { wedges: "shuffled", negatives: true, finish: 2, maxDarts: 4, exact: true, target: [80, 170], notGreedy: true },
            { wedges: "uneven", negatives: true, finish: 2, maxDarts: 3, target: [200, 400], notGreedy: true },
          ],
          person: true,
          bonusRoute: true,
          fullByS: 44,
        },
        oneSolution: { open: "any dart sequence reaching the target on the finishing ring counts; every level board is proved to have a checkout by scripts/number-levels-checkout-kakuro-check.ts" },
      },
      // D2: five odd boards, every one with two minus wedges and an exact dart count (3, 3, 4, 3, 4: at 4, 4 the kit's
      // near-perfect finished 73 % of rounds, under the 80 % the levels check asks); x4 on three, treble finish on two.
      expert: {
        settings: {
          boards: [
            { wedges: "uneven", negatives: true, finish: 2, maxDarts: 3, exact: true, target: [80, 170], notGreedy: true },
            { wedges: "uneven", negatives: true, quad: true, finish: 3, maxDarts: 3, exact: true, target: [150, 320], notGreedy: true },
            { wedges: "uneven", negatives: true, finish: 2, maxDarts: 4, exact: true, target: [80, 170], notGreedy: true },
            { wedges: "uneven", negatives: true, quad: true, finish: 2, maxDarts: 3, exact: true, target: [120, 280], notGreedy: true },
            { wedges: "uneven", negatives: true, quad: true, finish: 3, maxDarts: 4, exact: true, target: [150, 320], notGreedy: true },
          ],
          person: true,
          bonusRoute: true,
          fullByS: 53,
        },
        oneSolution: { open: "any dart sequence reaching the target on the finishing ring counts; every level board is proved to have a checkout by scripts/number-levels-checkout-kakuro-check.ts" },
      },
    },
  },
  // Night Shift (shiftRev 3, 2 Jan 2027): a mirror of NS_PACE_LEVELS (src/lib/arcade/nightshift.ts), which the sim
  // reads; nightshift-heist-check proves the two the same and every proved deal at every level to 200 through the server replay.
  nightshift: {
    levels: {
      easy: { settings: { seconds: 120, guards: "1-1-1", sentries: "0-1-1", cameras: "0-0-1", lights: "0-1-1", doors: "0-0-0", guardBeats: 4, reach: 3, spread: 1, crates: 13, parPct: 108, nonePct: 200 }, oneSolution: { proof: "scripts/nightshift-heist-check.ts" } },
      hard: { settings: { seconds: 100, guards: "1-2-2", sentries: "1-1-1", cameras: "0-1-1", lights: "1-1-1", doors: "1-1-1", guardBeats: 2, reach: 4, spread: 2, crates: 10, parPct: 125, nonePct: 250 }, oneSolution: { proof: "scripts/nightshift-heist-check.ts" } },
      expert: { settings: { seconds: 90, guards: "1-2-3", sentries: "1-1-1", cameras: "1-1-1", lights: "1-1-2", doors: "1-1-2", guardBeats: 2, reach: 4, spread: 2, crates: 10, parPct: 125, nonePct: 250 }, oneSolution: { proof: "scripts/nightshift-heist-check.ts" } },
    },
  },
  // Kakuro (numberLevels.ts): Joe's decision of 15 Nov 2026, today's 6 × 6 game is Hard; Normal (kakuroRev 3,
  // KAKURO_NORMAL there) is 6 × 6 with 16–19 white squares, grade 0–4, Easy 5 × 5, Expert 7 × 7. Every board has
  // exactly one solution (the solver's search) and, at every new level, the person-like solver completes it.
  // Codebreaker (codebreakerRev 3, 26 Dec 2026; plain data in puzzlesB/codebreaker.ts). Levers: pegs, colours, repeats,
  // tries, the codes the two free rows leave, the clock. Every code has one answer (itself); the target is proved for every
  // code a deal leaves possible (codebreaker-probes-check).
  codebreaker: {
    levels: {
      easy: { settings: { ...CODEBREAKER_PACE_LEVELS.easy }, oneSolution: { proof: "scripts/codebreaker-probes-check.ts" } },
      hard: { settings: { ...CODEBREAKER_PACE_LEVELS.hard }, oneSolution: { proof: "scripts/codebreaker-probes-check.ts" } },
      expert: { settings: { ...CODEBREAKER_PACE_LEVELS.expert }, oneSolution: { proof: "scripts/codebreaker-probes-check.ts" } },
    },
  },
  // Blueprint (Dec 2026, blueprintRev 1; plain data in blueprintLevels.ts). Levers: the base, the tallest, the views shown,
  // live matching and the lamp, the clock. Graded on the shadows, so every matching stack is an answer; the par (the fewest
  // cubes) is exact and proved against a brute force (blueprint-check).
  blueprint: {
    levels: {
      easy: { settings: { ...BLUEPRINT_KEPT_LEVELS.easy }, oneSolution: { proof: "scripts/blueprint-kept-check.ts" } },
      hard: { settings: { ...BLUEPRINT_KEPT_LEVELS.hard }, oneSolution: { proof: "scripts/blueprint-kept-check.ts" } },
      expert: { settings: { ...BLUEPRINT_KEPT_LEVELS.expert }, oneSolution: { proof: "scripts/blueprint-kept-check.ts" } },
    },
  },
  // Untangle (Dec 2026, untangleRev 1; plain data in untangleLevels.ts). Levers: beads, beads moved, pins, the clock. Any
  // layout with no crossing is an answer; the par (the fewest drags) is exact, proved by a lower bound met by real drags
  // (untangle-check).
  untangle: {
    levels: {
      easy: { settings: { ...UNTANGLE_PACE_LEVELS.easy }, oneSolution: { proof: "scripts/untangle-check.ts" } },
      hard: { settings: { ...UNTANGLE_PACE_LEVELS.hard }, oneSolution: { proof: "scripts/untangle-check.ts" } },
      expert: { settings: { ...UNTANGLE_PACE_LEVELS.expert }, oneSolution: { proof: "scripts/untangle-check.ts" } },
    },
  },
  kakuro: {
    levels: {
      easy: {
        // D2 (22 Nov 2026): fewer white squares, every one seen within two of the person-like solver's passes.
        settings: { size: 5, whiteMin: 9, whiteMax: 11, gradeMin: 0, gradeMax: 0, maxBlocks: 9, person: true, maxPasses: 2 },
        oneSolution: { proof: "scripts/number-levels-checkout-kakuro-check.ts" },
      },
      // D2 (Joe's decision 10: a Hard you can see): a wider grid, 7 squares across by 6 down, every board finished by
      // the person-like solver.
      hard: {
        settings: { size: 7, rows: 6, whiteMin: 20, whiteMax: 23, gradeMin: 0, gradeMax: 6, maxBlocks: 9, person: true },
        oneSolution: { proof: "scripts/number-levels-checkout-kakuro-check.ts" },
      },
      expert: {
        settings: { size: 7, whiteMin: 26, whiteMax: 28, gradeMin: 4, gradeMax: 12, maxBlocks: 12, person: true, fullByS: 77 },
        oneSolution: { proof: "scripts/number-levels-checkout-kakuro-check.ts" },
      },
    },
  },
  // Crowns (queens.ts QUEENS_LEVEL_RULES, 17 Dec 2026): the board's size, crowns a line (Expert two), the clock and
  // speed's full-by. Normal is 7 × 7 in 90 s. Every board has exactly one solution (queens-check solves each).
  queens: {
    levels: {
      easy: { settings: { size: 5, perLine: 1, timeMs: 60_000, fullByS: 20 }, oneSolution: { proof: "scripts/queens-check.ts" } },
      hard: { settings: { size: 8, perLine: 1, timeMs: 120_000, fullByS: 60 }, oneSolution: { proof: "scripts/queens-check.ts" } },
      expert: { settings: { size: 8, perLine: 2, timeMs: 120_000, fullByS: 90 }, oneSolution: { proof: "scripts/queens-check.ts" } },
    },
  },
  // Common Ground (commonGroundRev 2, duel/attentionPlay/commonGround.ts): pictures a card (the deck's order + 1), the
  // pairs that end the run and the full-speed time; 60 s at every level. Normal is 8 a card, 22 pairs, 36 s. Every pair
  // shares exactly one picture (common-ground-check proves each plane, attention-play-check every deal).
  commonground: {
    levels: {
      easy: { settings: groundSettings("easy"), oneSolution: { proof: "scripts/common-ground-check.ts" } },
      hard: { settings: groundSettings("hard"), oneSolution: { proof: "scripts/common-ground-check.ts" } },
      expert: { settings: groundSettings("expert"), oneSolution: { proof: "scripts/common-ground-check.ts" } },
    },
  },
  // Round Trip (roundTrip.ts ROUND_TRIP_LEVEL_RULES, Dec 2026): towns, their closest spacing, the clock and Expert's river
  // (every crossing 20 km, one ferry free). Normal is 11 towns in 75 s. Every map's best loop is exact (Held–Karp, checked
  // by brute force in roundtrip-check).
  roundtrip: {
    levels: {
      easy: { settings: { towns: 8, gapKm: 22, timeMs: 60_000 }, oneSolution: { proof: "scripts/roundtrip-check.ts" } },
      hard: { settings: { towns: 14, gapKm: 15, timeMs: 90_000 }, oneSolution: { proof: "scripts/roundtrip-check.ts" } },
      expert: { settings: { towns: 14, gapKm: 15, timeMs: 90_000, river: true }, oneSolution: { proof: "scripts/roundtrip-check.ts" } },
    },
  },
  // Who Blows First (blowFirstLevels.ts, blowRev 1): the rack, the bombs, the rates and the help. The beat is one second at
  // every level. The next bomb to blow is fixed by the numbers, and blowfirst-check proves every deal has one patient run.
  blowfirst: {
    levels: {
      easy: { settings: { ...BLOW_LEVELS.easy }, oneSolution: { proof: "scripts/blowfirst-check.ts" } },
      hard: { settings: { ...BLOW_LEVELS.hard }, oneSolution: { proof: "scripts/blowfirst-check.ts" } },
      expert: { settings: { ...BLOW_LEVELS.expert }, oneSolution: { proof: "scripts/blowfirst-check.ts" } },
    },
  },
  // Ballpark (numlineLevels.server.ts): Normal is today's game; three lines of five numbers at every level.
  numline: {
    levels: {
      // D2 (22 Nov 2026): every tenth of the ruler marked and numbered.
      easy: {
        settings: { lines: ["easy-10", "easy-100", "easy-1"], marks: 10, markLabels: true },
        oneSolution: { open: "estimation: every placement scores by distance" },
      },
      // D2 (22 Nov 2026, Joe): Hard is today's Hard lines on the bare ruler (no marks between the ends).
      hard: {
        settings: { lines: ["hard-1", "hard-sym-100", "hard-1000"] },
        oneSolution: { open: "estimation: every placement scores by distance" },
      },
      // D2 (22 Nov 2026, Joe): Expert opens on 0 to 10,000, then Hard's fractions and negatives, every end label shown,
      // in 75 s.
      expert: {
        settings: { lines: ["expert-10000", "hard-1", "hard-sym-100"], clockS: 75, fullByS: 45 },
        oneSolution: { open: "estimation: every placement scores by distance" },
      },
    },
  },
  // The Pattern overhaul (15 Nov 2026): one data file per game in ./pattern/.
  ...PATTERN_LEVELS,
  // The Word overhaul (15 Nov 2026, stage 3): one data file a game in ./word.
  ...WORD_LEVELS,
  // The Attention overhaul (stage 3, 15 Nov 2026): every lever per level in attentionLevels.data.ts, proved by
  // attention-levels-check (each level's boards: one answer, legibility, the clock, a human-like solver finishing Expert).
  // Matchmaker (pairRev 6, duel/attentionPlay/matchmaker.ts): the pairs, the opening look, the play clock after it,
  // speed's full-by (from the end of the look) and the card pictures drawn from.
  pairmatch: {
    levels: {
      easy: { settings: { ...PAIR_PLAY_LEVELS.easy }, oneSolution: { proof: ATTENTION_PROOF } },
      hard: { settings: { ...PAIR_PLAY_LEVELS.hard }, oneSolution: { proof: ATTENTION_PROOF } },
      expert: { settings: { ...PAIR_PLAY_LEVELS.expert }, oneSolution: { proof: ATTENTION_PROOF } },
    },
  },
  // Eagle Eye: each grid's size (a bigger grid grows downwards), the eagles facing the target, the first grid with two
  // facings and how many of each, the share of look-alikes (always exactly 45° off a target) and speed's full-by.
  // Every level, Normal included, plays scanRev 5's 60 s clock.
  symscan: {
    levels: {
      easy: { settings: { ...SCAN_LEVELS.easy }, oneSolution: { proof: ATTENTION_PROOF } },
      hard: { settings: { ...SCAN_LEVELS.hard }, oneSolution: { proof: ATTENTION_PROOF } },
      expert: { settings: { ...SCAN_LEVELS.expert }, oneSolution: { proof: ATTENTION_PROOF } },
    },
  },
  // Double Take (spotRev 6, duel/attentionPlay/doubleTake.ts): each scene's differences, the wrong taps a scene may
  // hold, the clock, speed's full-by and which changes are dealt (Hard and Expert the smaller, subtler ones).
  spotdiff: {
    levels: {
      easy: { settings: { ...SPOT_PLAY_LEVELS.easy }, oneSolution: { proof: ATTENTION_PROOF } },
      hard: { settings: { ...SPOT_PLAY_LEVELS.hard }, oneSolution: { proof: ATTENTION_PROOF } },
      expert: { settings: { ...SPOT_PLAY_LEVELS.expert }, oneSolution: { proof: ATTENTION_PROOF } },
    },
  },
  // Tally: the trays' shapes (none above 110; Easy three trays), each tray's answer range, the near-miss groups, the
  // comparison tray's closeness (Hard and Expert: bigger counts, smaller gaps), Expert's two-colour questions and no
  // marks, the clock and speed's full-by. Every answer is counted from the dealt tray itself, so there is one.
  countup: {
    levels: {
      easy: { settings: { ...TALLY_LEVELS.easy }, oneSolution: { proof: ATTENTION_PROOF } },
      hard: { settings: { ...TALLY_LEVELS.hard }, oneSolution: { proof: ATTENTION_PROOF } },
      expert: { settings: { ...TALLY_LEVELS.expert }, oneSolution: { proof: ATTENTION_PROOF } },
    },
  },
  // Bomb Defusal (bombVersion 4, duel/attentionPlay/bombDefusal.ts): the wires, the steps of the one answer, the cuts that
  // change the panel and the actions that need it a certain way, the card's clues (every one needed), Expert's check of
  // each step, the clock and speed's full-by. Every deal is proved by search to have exactly one answer.
  bomb: {
    levels: {
      easy: { settings: { ...BOMB_PACE2_LEVELS.easy }, oneSolution: { proof: ATTENTION_PROOF } },
      hard: { settings: { ...BOMB_PACE2_LEVELS.hard }, oneSolution: { proof: ATTENTION_PROOF } },
      expert: { settings: { ...BOMB_PACE2_LEVELS.expert }, oneSolution: { proof: ATTENTION_PROOF } },
    },
  },
  // Landing Lights (landingRev 4, 2 Jan 2027; lib/arcade/landing.ts LANDING_PACE2_SPECS): runways in use, the most planes
  // in the air, the goal, jets and helicopters, low-fuel planes and the gap between arrivals. A real-time game: every
  // dealt schedule is built with a planner's path log that lands every plane with no close call, and
  // scripts/landing-200-check.ts sends that log through the server's replay to 200 at every level.
  landing: {
    levels: {
      easy: { settings: { ...LANDING_PACE2_SPECS.easy }, oneSolution: { proof: "scripts/landing-200-check.ts" } },
      hard: { settings: { ...LANDING_PACE2_SPECS.hard }, oneSolution: { proof: "scripts/landing-200-check.ts" } },
      expert: { settings: { ...LANDING_PACE2_SPECS.expert }, oneSolution: { proof: "scripts/landing-200-check.ts" } },
    },
  },
  // Fragile (fragileRev 4, 2 Jan 2027; docs/arcade-standard/fragile.md "Levels"): plain data mirroring the sim's
  // FRAGILE_PACE2_LEVELS (fragile-check proves they agree): globes, how many up at once, gravity, the ring's half width and travel,
  // the ticks a gold globe stays gold (0 for good) and the heavy globes. Every dealt seed is proved at 200.
  fragile: {
    levels: {
      easy: { settings: { globes: 7, up: 3, gravity: 20, ring: 74, travel: 12, gold: 0, heavy: 0 }, oneSolution: { proof: "scripts/fragile-check.ts" } },
      hard: { settings: { globes: 20, up: 5, gravity: 31, ring: 54, travel: 85, gold: 360, heavy: 0 }, oneSolution: { proof: "scripts/fragile-check.ts" } },
      expert: { settings: { globes: 21, up: 5, gravity: 33, ring: 52, travel: 120, gold: 360, heavy: 4 }, oneSolution: { proof: "scripts/fragile-check.ts" } },
    },
  },
  // One Match (oneMatchRev 3, Jan 2027; lib/arcade/onematch.ts ONE_MATCH_LEVEL_SPECS and ONE_MATCH_PACE_BURN): the board, its bombs and arms, the gaps
  // the winning chain must cross, the loose bomb, the slow fuses, what a blind match may blow and how long the match burns. Expert's boards
  // come from a bank (onematchBank.server.ts): on each, missing the slow fuses points at a wrong bomb.
  // Every dealt board has exactly one bomb (and one way round for the loose one) that takes it all: scripts/onematch-check.ts,
  // and scripts/onematch-200-check.ts sends that run through the server's replay to 200 at every level.
  onematch: {
    levels: {
      easy: { settings: { ...ONE_MATCH_LEVEL_SPECS.easy, burn: ONE_MATCH_PACE_BURN.easy }, oneSolution: { proof: "scripts/onematch-check.ts" } },
      hard: { settings: { ...ONE_MATCH_LEVEL_SPECS.hard, burn: ONE_MATCH_PACE_BURN.hard }, oneSolution: { proof: "scripts/onematch-check.ts" } },
      expert: { settings: { ...ONE_MATCH_LEVEL_SPECS.expert, burn: ONE_MATCH_PACE_BURN.expert }, oneSolution: { proof: "scripts/onematch-check.ts" } },
    },
  },
  // Tight Fit (tightFitRev 3, Jan 2027; lib/arcade/tightfit.ts TIGHT_FIT_PACE_SPECS): walls, how long one takes to arrive,
  // shields, cubes and turns, flat crystals or none, the hidden cube, how near right the crystal arrives, how many of its 24
  // ways round may fit, the crystals that go through two walls in a row (pairs: how long each wall takes, the turns both ask for
  // and how many the wrong first fit costs), and Speed's two figures. One outline fits each hole; scripts/tightfit-200-check.ts sends the par
  // run through the server's replay to 200 at every level.
  tightfit: {
    levels: {
      easy: { settings: { ...TIGHT_FIT_PACE_SPECS.easy }, oneSolution: { proof: "scripts/tightfit-200-check.ts" } },
      hard: { settings: { ...TIGHT_FIT_PACE_SPECS.hard }, oneSolution: { proof: "scripts/tightfit-200-check.ts" } },
      expert: { settings: { ...TIGHT_FIT_PACE_SPECS.expert }, oneSolution: { proof: "scripts/tightfit-200-check.ts" } },
    },
  },
  // Labyrinth: the board's columns and rows (a bigger maze grows downwards), the route's length, the false trails (and
  // the long ones), turns and junctions on the route, the carving's branch share, Expert's hidden exit, the clock and
  // speed's full-by; mazeRev 8 (duel/attentionPlay/labyrinth.ts) adds the gates, their bypasses and their timing.
  maze: {
    levels: {
      easy: { settings: { ...MAZE_PLAY_LEVELS.easy }, oneSolution: { proof: ATTENTION_PROOF } },
      hard: { settings: { ...MAZE_PLAY_LEVELS.hard }, oneSolution: { proof: ATTENTION_PROOF } },
      expert: { settings: { ...MAZE_PLAY_LEVELS.expert }, oneSolution: { proof: ATTENTION_PROOF } },
    },
  },
  // Three Cups (Dec 2026, cupsRev 1; plain data in cupsLevels.ts): rounds, when the 4th and 5th cups join, the swaps and
  // the swap time (first round to last), the fake swaps and from which round, the misses a finish allows. Every round
  // has one answer, the cup the charge ends under, worked out from the deal (cups-check). cupsRev 2 (duel/attentionPlay/
  // threeCups.ts) keeps every figure, plays every shuffle and never deals a swap too long to follow. cupsRev 3 (duel/
  // attentionPlay/cupsHeats.ts) deals eight nine-second heats from its own table.
  cups: {
    levels: {
      easy: { settings: { ...CUPS_LEVELS.easy }, oneSolution: { proof: "scripts/cups-check.ts" } },
      hard: { settings: { ...CUPS_LEVELS.hard }, oneSolution: { proof: "scripts/cups-check.ts" } },
      expert: { settings: { ...CUPS_LEVELS.expert }, oneSolution: { proof: "scripts/cups-check.ts" } },
    },
  },
  // The Speed overhaul (stage 3, 15 Nov 2026; speedLevels.ts has each lever). Answers are timed taps, not a board with
  // one solution, so each level's uniqueness rule is open by design.
  // Flash: flashes, decoys a flash, the gold-like share of decoys, how long the gold stays up (Expert 1 s); 60 s.
  reaction: {
    levels: {
      easy: { settings: { ...FLASH_LEVELS.easy }, oneSolution: { open: "a reaction game: every tap is timed, nothing to solve" } },
      hard: { settings: { ...FLASH_LEVELS.hard }, oneSolution: { open: "a reaction game: every tap is timed, nothing to solve" } },
      expert: { settings: { ...FLASH_LEVELS.expert }, oneSolution: { open: "a reaction game: every tap is timed, nothing to solve" } },
    },
  },
  // Hundred Metres (Dec 2026, sprintRev 1): a mirror of SPRINT_LEVELS (src/lib/duel/sprintLevels.ts), which the deal copies
  // into the stored race (hurdles, their wobble, the take-off strip, the rhythm tolerance, the speed line); 25 s at every
  // level. sprint-check proves every level's races reach 200 through the server's grade.
  sprint: {
    levels: {
      easy: { settings: { ...SPRINT_LEVELS.easy }, oneSolution: { open: "a speed game: a timed run, nothing to solve" } },
      hard: { settings: { ...SPRINT_LEVELS.hard }, oneSolution: { open: "a speed game: a timed run, nothing to solve" } },
      expert: { settings: { ...SPRINT_LEVELS.expert }, oneSolution: { open: "a speed game: a timed run, nothing to solve" } },
    },
  },
  // Ascend: how many numbers and their range, the reshuffle interval, the clock and the order (Expert highest first).
  numhunt: {
    levels: {
      easy: { settings: { ...ASCEND_LEVELS.easy }, oneSolution: { open: "a speed game: the order is fixed, only taps are timed" } },
      hard: { settings: { ...ASCEND_LEVELS.hard }, oneSolution: { open: "a speed game: the order is fixed, only taps are timed" } },
      expert: { settings: { ...ASCEND_LEVELS.expert }, oneSolution: { open: "a speed game: the order is fixed, only taps are timed" } },
    },
  },
  // Don't Break the Chain: the chain's length, the tap windows, the reversed runs, the cycle's length and the clock.
  chain: {
    levels: {
      easy: { settings: { ...CHAIN_LEVELS.easy }, oneSolution: { open: "a speed game: each link's charm is fixed, only taps are timed" } },
      hard: { settings: { ...CHAIN_LEVELS.hard }, oneSolution: { open: "a speed game: each link's charm is fixed, only taps are timed" } },
      expert: { settings: { ...CHAIN_LEVELS.expert }, oneSolution: { open: "a speed game: each link's charm is fixed, only taps are timed" } },
    },
  },
  // True Colours (trueColours.ts TRUE_COLOURS_LEVEL_RULES, Dec 2026): objects on the table and on a card, each card's
  // window and its "full by" time, the trick cards. Normal is 5 objects, 2.4 s a card. Every card dealt has exactly one
  // right grab (asserted by the deal, counted again in truecolours-check).
  truecolours: {
    levels: {
      easy: { settings: { ...TRUE_COLOURS_LEVEL_RULES.easy }, oneSolution: { proof: "scripts/truecolours-check.ts" } },
      hard: { settings: { ...TRUE_COLOURS_LEVEL_RULES.hard }, oneSolution: { proof: "scripts/truecolours-check.ts" } },
      expert: { settings: { ...TRUE_COLOURS_LEVEL_RULES.expert }, oneSolution: { proof: "scripts/truecolours-check.ts" } },
    },
  },
  // Snap (snapLevels.ts, snapRev 2): the blocks of rules with their matches and look-alikes, the flips' pace and the pause
  // before a rule. Every match is fixed by the cards, so there is nothing to prove unique.
  snap: {
    levels: {
      easy: { settings: { ...SNAP_LEVELS.easy }, oneSolution: { open: "a speed game: the matches are fixed, only taps are timed" } },
      hard: { settings: { ...SNAP_LEVELS.hard }, oneSolution: { open: "a speed game: the matches are fixed, only taps are timed" } },
      expert: { settings: { ...SNAP_LEVELS.expert }, oneSolution: { open: "a speed game: the matches are fixed, only taps are timed" } },
    },
  },
  // Bonk: how long a target stays up (start and end of the run), the most up at once, the rule flips, the hedgehogs.
  whack: {
    levels: {
      easy: { settings: { ...BONK_LEVELS.easy }, oneSolution: { open: "a reaction game: every pop is timed, nothing to solve" } },
      hard: { settings: { ...BONK_LEVELS.hard }, oneSolution: { open: "a reaction game: every pop is timed, nothing to solve" } },
      expert: { settings: { ...BONK_LEVELS.expert }, oneSolution: { open: "a reaction game: every pop is timed, nothing to solve" } },
    },
  },
  // Tenfall: how many targets and the biggest, the operators dealt and the tiles' speed.
  tendrop: {
    levels: {
      easy: { settings: { ...TENFALL_LEVELS.easy }, oneSolution: { open: "a speed game: any taps that reach each target count" } },
      hard: { settings: { ...TENFALL_LEVELS.hard }, oneSolution: { open: "a speed game: any taps that reach each target count" } },
      expert: { settings: { ...TENFALL_LEVELS.expert }, oneSolution: { open: "a speed game: any taps that reach each target count" } },
    },
  },
  // Pull!: how many clays, how many fly as pairs (and triples), how many birds and the clays' speed.
  clayshoot: {
    levels: {
      easy: { settings: { ...PULL_LEVELS.easy }, oneSolution: { open: "a shooting game: every shot is timed, nothing to solve" } },
      hard: { settings: { ...PULL_LEVELS.hard }, oneSolution: { open: "a shooting game: every shot is timed, nothing to solve" } },
      expert: { settings: { ...PULL_LEVELS.expert }, oneSolution: { open: "a shooting game: every shot is timed, nothing to solve" } },
    },
  },
  // The Retro overhaul, stage 3 (16 Nov 2026): the Retro games' levels, plain data from retroLevels.ts.
  // brkRev 18 (2 Jan 2027; 17 since 26 Dec 2026): the wall, the lives, the paddle, the ball, the sliding rows and the charge, from its own table.
  breaker: retroGameLevels(BREAKER18_LEVELS),
  // hoverRev 18 (2 Jan 2027): the pace and the length, the gates, the tunnels and what stands in them, from the race's own table.
  hover: retroGameLevels(HOVER_SKIM_LEVELS_V18),
  // pinRev 14 (2 Jan 2027): its own levels (pinballCallTuning.ts).
  pinball: retroGameLevels(PIN_BUILD_LEVELS),
  // wavRev 20 (2 Jan 2027; 19 since 22 Dec 2026): the linked leaders' levels (wavefrontFleetTuning.ts).
  wavefront: retroGameLevels(FLEET20_LEVELS),
  // crossRev 18 (22 Dec 2026): the cargo run's levels (crossCargoTuning.ts).
  cross: retroGameLevels(CROSS_CARGO_LEVELS),
  // snakeRev 19 (31 Dec 2026, the rush): the pace, the tail's growth, the rocks, wormhole pairs and recoveries.
  snake: retroGameLevels(METEOR_RUSH_LEVELS),
  // The Reactor (reactorRev 2, 22 Dec 2026; docs/arcade-standard/reactor.md): the systems to run (3 heat, power,
  // pressure; 4 + the turbine; 5 + the coolant reserve; 6 + the backup), the bands' width, the drift (chevrons and its
  // pull a tick), the alarms and their steps and seconds, the turbine's window round the grid's demand and how often the
  // demand moves, the backup's trips. The sim's RC_LEVELS_V2, mirrored (reactor-check); Normal is 4 systems, 2800 bands,
  // 1 chevron (pull 2), 5 alarms of 4 steps in 7 s, a 2200 window, 3 demand moves.
  reactor: {
    levels: {
      easy: { settings: { systems: 3, span: 3600, drift: 1, pull: 2, alarms: 3, steps: 3, alarmS: 8, window: 0, demandMoves: 0, trips: 0 } },
      hard: { settings: { systems: 5, span: 2000, drift: 2, pull: 3, alarms: 7, steps: 5, alarmS: 6.5, window: 1800, demandMoves: 4, trips: 0 } },
      expert: { settings: { systems: 6, span: 1400, drift: 3, pull: 4, alarms: 9, steps: 6, alarmS: 6.5, window: 1400, demandMoves: 5, trips: 2 } },
    },
  },
  // blockfallRev 6 (22 Dec 2026): the gravity, the lock wait and the starting board, from its own table.
  blockfall: retroGameLevels(BLOCKFALL7_LEVELS),
  // The Storm (stormRev 4, 2 Jan 2027; docs/arcade-standard/storm.md): the hits, the strength and the gold of its three storms, each level dealt from its own proved deal.
  storm: retroGameLevels(STORM_THREE_V4),
  // Charge & Bank (Joulz, 18 Dec 2026; docs/arcade-standard/chargebank.md): bankRev 4's levels (1 Jan 2027), each from its own proved deal.
  chargebank: retroGameLevels(CB4_LEVELS),
  // Circuit Duel (Joulz, 18 Dec 2026; docs/arcade-standard/circuit.md): circuitRev 3's levels (1 Jan 2027), each from its own proved deal.
  circuit: retroGameLevels(CIRCUIT_LEVELS_V3),
  // Gold Rush (goldrushRev 4, 2 Jan 2027; docs/arcade-standard/goldrush.md "goldrushRev 4"): the lever is the cave (its
  // depth, open routes, rock, gems and walled gems) and the TNT. Plain data mirroring the sim's GOLDRUSH4_LEVELS (arcade-standard-check
  // proves they agree); each level deals from its own proved list (goldrushDealV4.server.ts), every seed at 200.
  goldrush: retroGameLevels(GOLDRUSH4_LEVELS_PLAIN),
  // Touchdown (touchdownRev 2, 22 Dec 2026; docs/arcade-standard/touchdown.md "touchdownRev 2"): the lever is the approach
  // (the pad's width, hills, rock stacks, towers, the wind) and the fuel a pad puts back. Plain data mirroring the sim's
  // TOUCHDOWN2_LEVELS (touchdown2-check proves they agree); each level deals its own proved list (touchdownDealV2.server.ts).
  touchdown: retroGameLevels(TOUCHDOWN2_LEVELS_PLAIN),
  // Past Lives (pastRev 3, 2 Jan 2027; docs/arcade-standard/pastlives.md): the lives and their cells, the walls, how far ahead a ghost shows its steps, and (Expert) ghosts that run back; the sim's own table, each level dealt from its own proved list.
  pastlives: retroGameLevels(PAST_LEVELS_V3),
  // Return to Sender (senderRev 3, 1 Jan 2027; docs/arcade-standard/sender.md): the waves, the steel, the hold, the help and how the ships move; the sim's own table, each level dealt from its own proved list.
  sender: retroGameLevels(VOLLEY_LEVELS),
  // Swallow the Sun and Flail (swallowRev 1, flailRev 1, 27 Dec 2026; docs/arcade-standard/swallow.md and flail.md "Levels"):
  // each level adds a thing to master (pairs, flares; armour, formations that turn, mines, chargers). Plain data mirroring the sims' tables
  // (swallow-check and flail-throw-check prove they agree); each level deals its own proved list.
  swallow: retroGameLevels(SWALLOW_LEVELS_PLAIN),
  flail: retroGameLevels(FLAIL_THROW_PLAIN),
  // The Divide (Joulz, 19 Dec 2026; docs/arcade-standard/divide.md): divideRev 3's levels (1 Jan 2027), each dealt from its own 1,000 proved boards.
  divide: retroGameLevels(DIVIDE_LEVELS_V3),
  // One Bolt and Hit Me (27 Dec 2026; docs/arcade-standard/onebolt.md, hitme.md): the tables the sims read, each level dealt from its own proved deal.
  onebolt: retroGameLevels(ONEBOLT3_LEVELS),
  hitme: retroGameLevels(HITME_LEVELS_V3),
  // All-Rounder (2 Jan 2027; docs/arcade-standard/allrounder.md): the table the sim reads, each level dealt from its own proved deal.
  allrounder: retroGameLevels(ROUNDER_LEVELS),
  // beatRev 16 (22 Dec 2026): the tracks' lanes, windows and fall (beatSongTuning.ts); the charts themselves are written
  // for each level.
  beat: retroGameLevels(SONG17_LEVELS),
  // burstRev 19 (2 Jan 2027; 18 since 22 Dec 2026): the fusions' levels (burstFusionTuning.ts).
  burst: retroGameLevels(FUSION19_LEVELS),
  // rallyRev 18 (2 Jan 2027): setups and finishes' levels (rallyAttackTuning.ts).
  rally: retroGameLevels(RALLY_BUILD_LEVELS),
  // Roofbound (flipRev 19, 1 Jan 2027, docs/arcade-standard/flip.md "flipRev 19"): how fast the ground carries the Captain, how close
  // the dangers stand, how many surfaces they shut and how long the cave is, from the sprint's own table. Older stamps read CAVE_LEVELS and CAVE_STEADY_LEVELS (flipCave.ts).
  flip: retroGameLevels(FR_LEVELS),
  // High Rise (skylineRev 16, 1 Jan 2027, docs/arcade-standard/skyline.md "skylineRev 16"): what the sim's THROW_RULES say of a
  // level (throwLevelShown, mirrored; skyline-throw-check): the first roof (px), the swing and how much quicker each floor makes
  // it (of 1000), the most ticks an overhang holds, the floors sway and wind start from and how strong they get, the ticks a
  // miss costs, and the floors and level floors for all the points.
  skyline: {
    levels: {
      easy: { settings: { roof: 220, swing: 5150, faster: 15, holdMost: 270, swayFrom: 10, swayMost: 28, gustFrom: 14, gust: 30, gustHigh: 64, miss: 120, fullFloors: 39, fullLevel: 58 } },
      hard: { settings: { roof: 200, swing: 5284, faster: 22, holdMost: 220, swayFrom: 8, swayMost: 40, gustFrom: 7, gust: 52, gustHigh: 92, miss: 180, fullFloors: 32, fullLevel: 46 } },
      expert: { settings: { roof: 200, swing: 5284, faster: 24, holdMost: 210, swayFrom: 5, swayMost: 44, gustFrom: 4, gust: 66, gustHigh: 104, miss: 180, fullFloors: 32, fullLevel: 42 } },
    },
  },
  // Iron Wall (bastionRev 8, 22 Dec 2026, docs/arcade-standard/bastion.md "bastionRev 8"): every level plays River Valley;
  // the sim's VALLEY_LEVELS_V10 (bastionRev 10), mirrored (bastion-valley-check): the roads in use, the tanks (and the last wave's), their
  // armour, the heavies, the pace in per cent, the reload's green zone in thousandths and the cannons' warning in ticks.
  bastion: {
    levels: {
      easy: { settings: { roads: 2, tanks: 15, lastWave: 3, armour: 113, heavies: 2, pace: 76, zoneW: 170, charge: 210 } },
      hard: { settings: { roads: 3, tanks: 27, lastWave: 7, armour: 142, heavies: 3, pace: 86, zoneW: 80, charge: 160 } },
      expert: { settings: { roads: 4, tanks: 32, lastWave: 9, armour: 148, heavies: 4, pace: 92, zoneW: 60, charge: 150 } },
    },
  },
  // Grappler's race through the forest (swingRev 24, 2 Jan 2027; docs/arcade-standard/swing.md "swingRev 24"): the gaps, the gates, the
  // river, the moving vines, the canopy and the pterodactyl, from the race's own table. swingRev 23 reads SWING_FLOW_LEVELS (swingRace.ts).
  swing: retroGameLevels(GR_LEVELS),
  // Moon Climb (ricoRev 12, the 90 second race; docs/arcade-standard/ricochet.md "ricoRev 12"): the sim reads the stored
  // level (moonRace.ts MOON_TALL_LEVELS, mirrored; moon-race-check holds them equal): the summit, the time for all the
  // speed points, the least gap between blades at the top (px), the share of the wall patches' weight that is ice (Normal 1 in 3 of
  // ice, moss and vines), the knock-down and the lanterns in a chain. Normal: 525 m, 73 s, 405 px, 7 m, one lantern.
  ricochet: {
    levels: {
      easy: { settings: { summitM: 550, targetS: 4400 / 60, bladeGapPx: 445, ice: 0.17, knockM: 5, lanterns: 1 } },
      hard: { settings: { summitM: 490, targetS: 4400 / 60, bladeGapPx: 260, ice: 0.5, knockM: 7, lanterns: 1 } },
      expert: { settings: { summitM: 480, targetS: 4400 / 60, bladeGapPx: 200, ice: 0.5, knockM: 8, lanterns: 2 } },
    },
  },
  // Orbit (orbitRev 20, the race to the sun, 22 Dec 2026; docs/arcade-standard/orbit.md "orbitRev 20"): the sim reads the
  // stored level (orbitRace.ts ORBIT_PACED_LEVELS since orbitRev 22, mirrored; orbit-race-check holds them equal): the orbits' size (px) and a
  // lap (ticks) from the first planet to the last, how many belts, asteroid fields, moons and black holes, half the gap
  // through a field (px) and the time for all the speed points (ticks). Normal: 98 to 74 px, 6 belts, 3 fields, 4 moons, 2 black holes.
  orbit: {
    levels: {
      easy: { settings: { ringPx: [118, 104], lapTicks: [160, 146], belts: 0, fields: 0, moons: 2, holes: 0, gapPx: 44, targetTicks: 4200 } },
      hard: { settings: { ringPx: [82, 56], lapTicks: [106, 82], belts: 10, fields: 4, moons: 4, holes: 2, gapPx: 36, targetTicks: 4200 } },
      expert: { settings: { ringPx: [76, 54], lapTicks: [102, 82], belts: 14, fields: 4, moons: 4, holes: 3, gapPx: 38, targetTicks: 4200 } },
    },
  },
  // The Cards & Board overhaul, stage 3 (15 Nov 2026; docs/arcade-standard/<game>.md "Levels"). Each game's sim holds the
  // authoritative rules per level (FC_LEVEL_RULES, MAHJONG_LEVEL_RULES, TP_LEVEL_RULES, FH_LEVEL_RULES, PY_LEVEL_RULES);
  // these settings mirror them for the phone's selectors and the docs (cards-levels-check proves they match). Every
  // level's deals are proved clearable by cards-levels-check (banks re-solved, built deals proved by their witnesses).
  freecell: {
    levels: {
      // freecellRev 9 (2 Jan 2027, FC_V9_TABLE, FC_V9_SPEED_S): 28 / 36 (Normal) / 40 / 44 cards on 5 / 5 / 4 / 2 free cells.
      easy: { settings: { cards: 28, cells: 5, undo: "a move", hints: "practice", parFull: "a quarter over par", speedFullS: 15 }, oneSolution: { proof: "scripts/cards-board-stamps-check.ts" } },
      hard: { settings: { cards: 40, cells: 4, undo: "a move", hints: "practice", parFull: "a quarter over par", speedFullS: 36 }, oneSolution: { proof: "scripts/cards-board-stamps-check.ts" } },
      expert: { settings: { cards: 44, cells: 2, undo: "a move", hints: "practice", parFull: "a quarter over par", speedFullS: 42, parMax: 36 }, oneSolution: { proof: "scripts/cards-board-stamps-check.ts" } },
    },
  },
  mahjong: {
    levels: {
      // mahjongRev 8 (2 Jan 2027, MAHJONG_CLOCKS: 110 / 90 (Normal) / 75 / 65 s) on mahjongRev 7's stacks (MAHJONG_TWO_RULES): 48 tiles
      // and two bridges at every level. The other levers are how many tiles
      // lie in the way of each gold-capped pair's two tiles, at least (Normal 0 and 1), and the faces dealt four times (Normal 4).
      easy: { settings: { tiles: 48, bridges: 2, dig: [0, 0], quads: 2, hints: "free", speedFullS: 50, seconds: 110 }, oneSolution: { proof: "scripts/mahjong-two-check.ts" } },
      hard: { settings: { tiles: 48, bridges: 2, dig: [1, 1], quads: 7, hints: "none", speedFullS: 48, seconds: 75 }, oneSolution: { proof: "scripts/mahjong-two-check.ts" } },
      expert: { settings: { tiles: 48, bridges: 2, dig: [1, 2], quads: 9, hints: "none", speedFullS: 46, seconds: 65 }, oneSolution: { proof: "scripts/mahjong-two-check.ts" } },
    },
  },
  tripeaks: {
    levels: {
      // tripeaksRev 9 (2 Jan 2027, SUMMIT9_SECONDS, SUMMIT_DRAWS): the lever is seconds on the clock 90 / 75 (Normal) / 55 / 40; one park a game.
      easy: { settings: { seconds: 90, stockTurns: 23, glow: true, wrap: true, parks: 1, undos: 0, hints: "none" }, oneSolution: { proof: "scripts/summit-park-check.ts" } },
      hard: { settings: { seconds: 55, stockTurns: 18, glow: false, wrap: true, parks: 1, undos: 0, hints: "none" }, oneSolution: { proof: "scripts/summit-park-check.ts" } },
      expert: { settings: { seconds: 40, stockTurns: 14, glow: false, wrap: true, parks: 1, undos: 0, hints: "none" }, oneSolution: { proof: "scripts/summit-park-check.ts" } },
    },
  },
  fivehands: {
    levels: {
      // fiveHandsRev 5 (22 Dec 2026, FH_DRAFT_SECONDS): one hands table at every level; the clock and how hard the decks'
      // cards pull against each other (fiveHandsDraftDecks.server.ts; fivehands-draft-check proves every deck reaches 200).
      easy: { settings: { seconds: 120, conflict: "least", guide: "marked squares" }, oneSolution: { proof: "scripts/fivehands-draft-check.ts" } },
      hard: { settings: { seconds: 75, conflict: "more", guide: "none" }, oneSolution: { proof: "scripts/fivehands-draft-check.ts" } },
      expert: { settings: { seconds: 60, conflict: "most", guide: "none" }, oneSolution: { proof: "scripts/fivehands-draft-check.ts" } },
    },
  },
  // Thirteen (D6, 23 Nov 2026): pyramidRev 4's rows, a mirror of PY_LEVEL_RULES_V4 in src/lib/arcade/cards/pyramid.ts
  // (d6-cards-levels-check proves the two the same).
  pyramid: {
    levels: {
      easy: { settings: { rows: 6, cards: 21, stock: 31, passes: 3, glow: true, kings: "1 or 3", deals: "any proved", hints: "free", speedFullS: 20, pairsFull: 9 }, oneSolution: { proof: "scripts/d6-cards-levels-check.ts" } },
      hard: { settings: { rows: 8, cards: 36, stock: 16, passes: 1, glow: false, kings: "2 or 4", deals: "harder", hints: "none", speedFullS: 35, pairsFull: 16 }, oneSolution: { proof: "scripts/d6-cards-levels-check.ts" } },
      expert: { settings: { rows: 9, cards: 45, stock: 7, passes: 1, glow: false, kings: "3", deals: "hardest", hints: "none", speedFullS: 42, pairsFull: 21 }, oneSolution: { proof: "scripts/d6-cards-levels-check.ts" } },
    },
  },
  // Rummy Rush (22 Dec 2026, rummyRev 2): a mirror of RUMMY_LEVELS_V2 (src/lib/arcade/cards/rummyLevels.ts), which the sim
  // reads; rummy-par-check proves the two the same and replays every level's proof lines to 200.
  rummy: {
    levels: {
      easy: { settings: { seconds: 120, discard: true, melds: "shown", pars: "3-10", opens: "one triple", rebuilding: "least" }, oneSolution: { proof: "scripts/rummy-par-check.ts" } },
      hard: { settings: { seconds: 75, discard: true, melds: "shown", pars: "8-13", opens: "nothing combined", rebuilding: "more" }, oneSolution: { proof: "scripts/rummy-par-check.ts" } },
      expert: { settings: { seconds: 60, discard: true, melds: "shown", pars: "8-13", opens: "nothing combined", rebuilding: "most" }, oneSolution: { proof: "scripts/rummy-par-check.ts" } },
    },
  },
  // Coral Pop: bubbleRev 17's levels (2 Jan 2027), a copy of BUB_V17_LEVELS in src/lib/arcade/bubble.ts, which the sim reads
  // (coral-shots-check proves the two agree). The lever is the reef's support: single roots / two clusters on double roots that
  // swing (Normal) / a bridge between them / two bridges and a sixth colour.
  bubble: {
    levels: {
      easy: { settings: { colours: 3, rows: 10, widths: [], rootsEach: [], full: 0, links: 0, patch: [2, 3], tips: [2, 3], deep: 99, chestRow: 4, every: 10, trail: 2, par: 14, none: 36 } },
      hard: { settings: { colours: 5, rows: 11, widths: [4, 4], rootsEach: [2, 2], full: 6, links: 1, patch: [1, 3], tips: [4, 6], deep: 4, chestRow: 2, every: 9, trail: 1, par: 20, none: 44 } },
      expert: { settings: { colours: 6, rows: 11, widths: [4, 4], rootsEach: [2, 2], full: 7, links: 2, patch: [1, 3], tips: [4, 6], deep: 4, chestRow: 2, every: 8, trail: 0, par: 22, none: 48 } },
    },
  },
  // Ball Tracker (D6, 27 Nov 2026): btRev 9's levels, a mirror of BT_D6_LEVELS in src/lib/arcade/ballTrack.ts, which the
  // builder reads (scripts/balltrack-d6-deal.ts; d6-strategy-levels-check proves the two the same). The lever is the marble
  // colours and their cups: 3 / 4 (Normal) / 5 (a purple star joins) / 5 with a faster release and more cup moves (the
  // board holds five cups at most). Each part is full at the level's own figure (homeFull, goldFull, comboFull, boostFull).
  // Since btRev 11 (comebacks build 2, 18 Dec 2026) Ball Tracker is a Logic puzzle, so the one-solution rule reaches its levels (difficulty-check):
  // every deal is proved solvable at exactly its par by brute force (balltrack-logic-check), not proved to have a single answer, so each level says so.
  balltrack: {
    levels: {
      easy: { settings: { colours: 3, balls: 16, dropTicks: 190, moves: 0, golds: 7, boosts: 4, homeFull: 14, goldFull: 6, comboFull: 10, boostFull: 14 }, oneSolution: BALLTRACK_OPEN },
      hard: { settings: { colours: 5, balls: 40, dropTicks: 78, moves: 4, golds: 6, boosts: 3, homeFull: 33, goldFull: 5, comboFull: 20, boostFull: 33 }, oneSolution: BALLTRACK_OPEN },
      expert: { settings: { colours: 5, balls: 42, dropTicks: 72, moves: 6, golds: 6, boosts: 2, homeFull: 37, goldFull: 4, comboFull: 20, boostFull: 37 }, oneSolution: BALLTRACK_OPEN },
    },
  },
  // Gemstone: matchupRev 17's levels (2 Jan 2027), a copy of MATCHUP_V17_LEVELS (d6-strategy-levels-check proves the two the
  // same). The lever is the colours on the board: 5 / 6 (Normal) / 7 (the cyan heart) / 8 (a white pearl too).
  matchup: {
    levels: {
      easy: { settings: { colours: 5, goals: [16, 22, 28, 34, 40], ice: 5, hintS: 3, preview: 3, stones: 0 } },
      hard: { settings: { colours: 7, goals: [14, 16, 18, 20, 22, 24, 26], ice: 18, hintS: 0, preview: 2, stones: 3 } },
      expert: { settings: { colours: 8, goals: [14, 16, 17, 18, 20, 21, 22, 24], ice: 14, hintS: 0, preview: 2, stones: 5 } },
    },
  },
  // Tilt: tiltRev 15's levels (22 Dec 2026) with tiltRev 16's maze times (2 Jan 2027), a copy of tiltV16LevelSettings in src/lib/arcade/tiltPlates.ts, which the
  // sim reads (tilt-plates-check proves the two the same). The lever is what one lean must do at once: one marble / one, then
  // two (Normal) / two, and a pressure plate on two mazes / two, a key gate and a plate gate on every maze.
  tilt: {
    levels: {
      easy: { settings: { mazes: 3, sizes: [11, 11, 13], routes: [28, 28, 34], pits: [0, 0, 0], ice: [0, 0, 0], twoMazes: [], plateMazes: [], keyMazes: [1, 2, 3], parScale: 108, parNone: 145 } },
      hard: { settings: { mazes: 4, sizes: [11, 11, 13, 13], routes: [28, 24, 42, 30], pits: [3, 2, 4, 3], ice: [2, 1, 2, 2], twoMazes: [1, 2, 4], plateMazes: [2, 4], keyMazes: [1, 3, 4], parScale: 95, parNone: 135 } },
      expert: { settings: { mazes: 4, sizes: [13, 13, 15, 15], routes: [30, 32, 34, 36], pits: [3, 3, 4, 4], ice: [3, 3, 4, 4], twoMazes: [1, 2, 3, 4], plateMazes: [1, 2, 3, 4], keyMazes: [1, 2, 3, 4], parScale: 94, parNone: 130 } },
    },
  },
  // Rainbow Bridge: inkRev 22's levels (1 Jan 2027), a copy of INK_PLUCK_LEVELS in src/lib/arcade/inkPluck.ts, which the sim
  // reads (ink-pluck-check proves the two agree): the pot's width on each of the six drops, how exact a pluck must be, how much
  // of the throw the dots show, the ink, the pot's slide and the birds' sway.
  inkbridge: {
    levels: {
      easy: { settings: { potW: [130, 112, 108, 108, 108, 130], win: 8, perfect: 2, fade: 8, see: 400, parPct: 112, inkPct: 290, inkZero: 165, speedFullLeftS: 36, sway: 0, slide: 34, slidePeriod: 330 } },
      hard: { settings: { potW: [130, 80, 78, 76, 74, 110], win: 5, perfect: 1, fade: 5, see: 48, parPct: 105, inkPct: 210, inkZero: 138, speedFullLeftS: 37, sway: 18, slide: 52, slidePeriod: 280 } },
      expert: { settings: { potW: [130, 70, 68, 66, 64, 98], win: 4, perfect: 1, fade: 5, see: 30, parPct: 104, inkPct: 185, inkZero: 135, speedFullLeftS: 36, sway: 28, slide: 58, slidePeriod: 250 } },
    },
  },
  // Crazy Golf (golfRev 3, the Crazy Golf overhaul; docs/arcade-standard/minigolf.md "Levels"): each level's rules live
  // in the sim (MG_LEVELS: par, the stroke limit, the sails, the extra hazards, the slopes, the Speed time) and every
  // level's pars are proven on the hole bank; the deal reads `context.level` (sports.server.ts generateMinigolf).
  minigolf: { levels: { easy: { settings: {} }, hard: { settings: {} }, expert: { settings: {} } } },
  // Ringer (alleyRollRev 4, 22 Dec 2026; docs/arcade-standard/alleyroll.md "alleyRollRev 4"): the ring's speed, the cups'
  // catch radius, the lanes' pulse, the ring's reversals, the second ring and which way it turns, Expert's pin. A mirror of
  // AR4_LEVELS in src/lib/arcade/ringer3.ts (the sim reads its own; sports-gameplay-check proves the two match). Each
  // level deals from its own proved deal (alleyrollDealV4.server.ts; alleyRollRev 5, the same settings:
  // alleyrollDealV5.server.ts, sports-feel-check).
  alleyroll: {
    levels: {
      easy: { settings: { speed: [90, 120], catchR: 9, pulse: false, reverse: false, rings: 1, pin: false, dead: false, guide: true, oppose: false } },
      hard: { settings: { speed: [150, 190], catchR: 7, pulse: true, reverse: true, rings: 2, pin: false, dead: false, guide: false, oppose: true } },
      expert: { settings: { speed: [170, 210], catchR: 6, pulse: true, reverse: true, rings: 2, pin: true, dead: false, guide: false, oppose: true } },
    },
  },
  // Swish (binRev 12, 23 Dec 2026; docs/arcade-standard/bintoss.md "binRev 12"): items a set-up, glass, what each throw
  // adds ("m" an item moves, "b" the bucket moves, "d" a two-item call) and how exact a flick must be (screen degrees ×10
  // and speed %, each way). A mirror of SW12_LEVELS in src/lib/arcade/swish10.ts (the sim reads its own;
  // sports-controls-check proves the two match). Each level deals from its own proved deal (swishDealV12.server.ts).
  bintoss: {
    levels: {
      easy: { settings: { items: 1, glass: false, plan: ["", "", "", "", "", "", "", "", "", ""], room: { angle: 40, speed: 10 } } },
      hard: { settings: { items: 3, glass: true, plan: ["md", "bd", "mb", "md", "bd", "mb", "md", "bd", "mb", "md"], room: { angle: 30, speed: 8 } } },
      expert: { settings: { items: 3, glass: true, plan: ["mbd", "mbd", "mbd", "mbd", "mbd", "mbd", "mbd", "mbd", "mbd", "mbd"], room: { angle: 25, speed: 7 } } },
    },
  },
  // Flightpath (bullRev 13, 2 Jan 2027; docs/arcade-standard/bullseye.md "bullRev 13"): how long the sight stays closed
  // (`breath`, ticks), the wobble open (`sway`, cm) and closed (`hold`, tenths of a cm), the ticks it takes to steady, how
  // far off the gold an arrow starts, the wind, the sets with gusts, a sliding boss and a longer range. A mirror of
  // FP13_LEVELS in src/lib/arcade/flight10.ts (the sim reads its own; arcade-difficulty-check proves the two match). Each level
  // deals from its own proved deal (flightDealV12.server.ts).
  bullseye: {
    levels: {
      easy: { settings: { breath: 180, sway: 8, wind: 1, windMax: 2, gusts: false, slideEnds: [4], bob: false, hoopFrom: 12, hoops: 0, farEnd: false, heartbeat: false, gustSets: [], farSets: [], windFrom: 3, hold: 14, steady: 26, off: 16, slideBy: 8, leanPct: 50, gustPct: 50, slideTicks: [400, 81] } },
      hard: { settings: { breath: 108, sway: 12, wind: 2, windMax: 5, gusts: true, slideEnds: [3, 4], bob: false, hoopFrom: 12, hoops: 0, farEnd: false, heartbeat: false, gustSets: [2, 3, 4], farSets: [3, 4], windFrom: 1, hold: 14, steady: 36, off: 24, slideBy: 16, leanPct: 50, gustPct: 50, slideTicks: [320, 61] } },
      expert: { settings: { breath: 78, sway: 14, wind: 2, windMax: 6, gusts: true, slideEnds: [3, 4], bob: true, hoopFrom: 12, hoops: 0, farEnd: false, heartbeat: false, gustSets: [2, 3, 4], farSets: [2, 3, 4], windFrom: 1, hold: 14, steady: 40, off: 28, slideBy: 16, leanPct: 50, gustPct: 50, slideTicks: [320, 61] } },
    },
  },
  // Stampede (stampedeLevels.ts, stampedeRev 1; docs/arcade-standard/stampede.md "Levels"): the help on the gates, the lines
  // that sit off centre or slide, three gates side by side and how much of the best split each wall asks for. Each level deals
  // from its own proved list (stampedeDeal.server.ts).
  stampede: {
    levels: {
      easy: { settings: { ...STAMPEDE_LEVELS.easy } },
      hard: { settings: { ...STAMPEDE_LEVELS.hard } },
      expert: { settings: { ...STAMPEDE_LEVELS.expert } },
    },
  },
  // Swerve's space race (swerveRev 8, 2 Jan 2027; docs/arcade-standard/swerve.md "swerveRev 8"): how long the course is, the ship's speed, the slots, the
  // bends, the ridges and how much rock stands in the way, from the race's own table. The older stamps read SV_LEVELS (swerve2.ts).
  swerve: retroGameLevels(SVR_LEVELS_8),
  // Home Run (homerunRev 5, the Home Run and Top Bins overhaul, 15 Nov 2026): the innings' pitch speeds, balls in the
  // first 24 pitches, the Contact / Power windows, the PERFECT window, the curveball's bend and the fielders' reach.
  // A mirror of HR_LEVEL_SETTINGS in src/lib/arcade/homerunInnings.ts (the sim reads its own; homerun-innings-check
  // proves the two match). Each level deals from its own proved deal (homerunDealV5.server.ts).
  homerun: {
    levels: {
      // D6 (23 Nov 2026, homerunRev 6's levels: HR_LEVEL_SETTINGS' "easy6", "hard6" and "expert6"): the lever is pitch speed.
      easy: { settings: { flight: { 0: [52, 58], 1: [64, 70], 3: [76, 84] }, balls: 3, winContact: 9, winPower: 6, perfect: 2, bend: 300, reach: 600, ballOff: [14, 34], outs: 5, runsFull: 12, homersFull: 10, streakFull: 10, eyeFull: 2 } },
      hard: { settings: { flight: { 0: [31, 34], 1: [42, 46], 3: [56, 61] }, balls: 8, winContact: 4, winPower: 3, perfect: 1, bend: 1300, reach: 1350, ballOff: [8, 24], runsFull: 18, homersFull: 10, streakFull: 16, eyeFull: 5 } },
      expert: { settings: { flight: { 0: [27, 29], 1: [37, 40], 3: [51, 55] }, balls: 9, winContact: 4, winPower: 2, perfect: 1, bend: 1600, reach: 1650, ballOff: [5, 17], runsFull: 10, homersFull: 10, streakFull: 6, eyeFull: 5 } },
    },
  },
  // Top Bins (sports feel, 30 Dec 2026, freekickRev 11; before it natural controls' 10, the agreed gameplay's 9 and D6's 7): the players in the wall the
  // lever, with the keeper (reaction, speed, stretch, lean, shots read), the corner targets' size, the wind, the rain, the pass's ring
  // and window, and how far out and wide the kicks are. A mirror of FK11_LEVEL_SETTINGS in src/lib/arcade/freekickV8.ts
  // (sports-feel-check proves the two match). Each level deals from its own proved deal (freekickDealV11.server.ts).
  freekick: {
    levels: {
      easy: { settings: { wall: [3, 3], jumpers: 4, late: false, hoopR: 650, react: 24, speed: 58, lean: 0, reads: 0, curlPermille: 1000, wind: 0, ring: 84, window: 14, defender: false, feint: false, near: 17000, far: 22000, across: 4500, stretch: 3300 } },
      hard: { settings: { wall: [5, 5], jumpers: 5, late: true, hoopR: 480, react: 17, speed: 75, lean: 600, reads: 2, curlPermille: 600, wind: 300, ring: 66, window: 8, defender: true, feint: true, near: 19000, far: 26000, across: 7000, stretch: 3500 } },
      expert: { settings: { wall: [5, 5], jumpers: 5, late: true, hoopR: 420, react: 15, speed: 76, lean: 600, reads: 2, curlPermille: 600, wind: 450, ring: 60, window: 6, defender: true, feint: true, near: 20000, far: 27000, across: 8000, stretch: 3600 } },
    },
  },
  // Cue Ball (the Sports overhaul's stage 3, 15 Nov 2026; docs/arcade-standard/pool.md "Levels"): the same layouts and
  // physics at every level (poolRev 4's proved bank proves 200 at each); a level changes what the aim preview shows and a
  // foul's cost; Easy also opens the black with 2 of the player's 7 still up (blackAt, POOL_LEVEL_BLACK_AT; Joe, 16 Nov
  // 2026). The sim reads POOL_V10_FOUL since poolRev 10 (src/lib/arcade/pool.ts), mirrored here.
  pool: {
    levels: {
      easy: { settings: { preview: "long", foul: 5, blackAt: 2 } },
      hard: { settings: { preview: "short", foul: 8 } },
      expert: { settings: { preview: "ghost", foul: 10 } },
    },
  },
  // Apex (stage 3, 16 Nov 2026; docs/arcade-standard/racing.md "Levels"): racingRev 4's settings per level, stamped on
  // the deal as `racingLevel` (sports.server.ts) so the sim plays the stored copy (src/lib/arcade/racing.ts
  // RacingLevelSettings). keep: the gravel's % of speed kept; road / kerb / wall: lateral units (Normal 65536 / 73728 /
  // 131072); tight: added to every hairpin's peak (tightBy per circuit: Expert keeps Ridge Loop's own, Joe 16 Nov 2026); aids: 2 signs, boards and braking points, 1 signs and boards, 0 signs
  // only; pace: the full pace per circuit (tenths of a km/h), the oracle's on Expert's tighter hairpins.
  racing: {
    levels: {
      // D6 (23 Nov 2026, racingRev 5's levels; the deal stamps this copy as racingLevel): the lever is road width, 130 % /
      // 100 % (Normal, 65,536) / 85 % / 72 %, the kerb (the clean edge) and the wall moving with it.
      // Each level's par pace (pace, per circuit), spread and clean sectors for the full part set from 96 room deals
      // (scripts/d6-ladder.ts, the skill-band bots under HUMAN_LIMITS: the elite keeps 7 / 4 / 3 / 1 sectors clean).
      easy: { settings: { keep: 80, road: 85197, kerb: 93389, wall: 150733, tight: 0, aids: 2, pace: [2116, 2288, 1888], spread: 900, cleanFull: 4 } },
      hard: { settings: { keep: 50, road: 55700, kerb: 63892, wall: 98298, tight: 0, aids: 1, pace: [2054, 2227, 1857], spread: 350, cleanFull: 3 } },
      expert: { settings: { keep: 35, road: 47200, kerb: 55392, wall: 89798, tight: 2, tightBy: [2, 2, 0], aids: 0, pace: [1945, 2102, 1823], spread: 200, cleanFull: 1 } },
    },
  },
  // Slipstream (slipstreamRev 4, 2 Jan 2027, the difficulty pass; docs/arcade-standard/slipstream.md "Levels"): plain data mirroring
  // the sim's SLIPSTREAM_LEVELS_V4 (lengths in 1/256 m). The levers are the dive's window (swoopPerfect) and burst (top, diveE),
  // how much a wheel saves, and how far apart the five rivals ride (rLadder); the cover window moves with them as before.
  // Each level deals from its own proved list (slipstreamDealV4.server.ts), every seed at 200.
  slipstream: {
    levels: {
      easy: { settings: { cruise: 50, sprint: 90, draftBonus: 17, draftGap: 1024, outer: 247, eStart: 700, sprintCost: 3, draftCost: 1, regen: 4, rCruise: [57, 61], rStrength: [0, 0], rSeg: [150, 300], rAttack16: 2, rAttackV: 68, rKick: [68, 72], rKickM: [120, 200], highCost: 2, swoopPerfect: 420, swoopGood: 1536, swoopTicks: 140, swoopV: 11, coverTicks: 75, coverReach: 3584, laps: 5, run: 5400, lapUp: [0, 1, 2, 3, 4], winAt: [4200, 4560], top: [40, -6, -9], diveE: 280, rLadder: [-5, -1, 2, 6, 11] } },
      hard: { settings: { cruise: 46, sprint: 94, draftBonus: 14, draftGap: 1024, outer: 247, eStart: 600, sprintCost: 3, draftCost: 1, regen: 5, rCruise: [55, 59], rStrength: [0, 0], rSeg: [130, 260], rAttack16: 4, rAttackV: 69, rKick: [69, 73], rKickM: [160, 260], highCost: 2, swoopPerfect: 300, swoopGood: 1536, swoopTicks: 140, swoopV: 11, coverTicks: 58, coverReach: 2560, laps: 5, run: 5400, lapUp: [0, 1, 2, 3, 4], winAt: [4200, 4560], top: [48, -5, -7], diveE: 420, rLadder: [-7, -3, 2, 7, 12] } },
      expert: { settings: { cruise: 45, sprint: 94, draftBonus: 12, draftGap: 1024, outer: 247, eStart: 600, sprintCost: 3, draftCost: 1, regen: 4, rCruise: [54, 58], rStrength: [0, 0], rSeg: [120, 240], rAttack16: 5, rAttackV: 68, rKick: [68, 72], rKickM: [170, 270], highCost: 2, swoopPerfect: 280, swoopGood: 1536, swoopTicks: 150, swoopV: 11, coverTicks: 50, coverReach: 2304, laps: 5, run: 5400, lapUp: [0, 1, 2, 3, 4], winAt: [4200, 4560], top: [56, -5, -7], diveE: 420, rLadder: [-9, -4, 2, 8, 13] } },
    },
  },
  // Puck Rush (puckRev 4, 2 Jan 2027; docs/arcade-standard/puckrush.md "Levels"): plain data mirroring PR4_LEVELS
  // (arcade-difficulty-check proves they agree). A run in quarters by the goals made, each: what stands on the table, how far
  // the keeper glides either side of the middle, how much further it would have gone while it waits there, how fast, its dash, how many ticks late it reacts, how far it dashes, and
  // the degrees either way a serve's proved strike still scores. Distances in table units (the table is 2 wide, 3.6 long),
  // speeds in table units a tick. Every serve of every deal is proved (the deal re-rolls a serve until a strike scores on it).
  puckrush: {
    levels: {
      easy: { settings: { target: 10, quarters: [["open", 0.38, 0.4, 0.0065, 0.01, 36, 0.06, 3.3], ["open", 0.38, 0.4, 0.0078, 0.013, 33, 0.08, 3.3], ["open", 0.38, 0.4, 0.0091, 0.015, 30, 0.1, 3.1], ["open", 0.38, 0.4, 0.0117, 0.017, 28, 0.12, 2.8]] } },
      hard: { settings: { target: 10, quarters: [["pillar", 0.36, 0.25, 0.01, 0.017, 26, 0.15, 2.2], ["bar", 0.36, 0.25, 0.012, 0.02, 23, 0.18, 2], ["both", 0.36, 0.25, 0.013, 0.022, 21, 0.2, 1.8], ["both", 0.36, 0.25, 0.015, 0.025, 19, 0.22, 1.5]] } },
      expert: { settings: { target: 10, quarters: [["pillar", 0.36, 0.25, 0.011, 0.02, 23, 0.18, 2], ["bar", 0.36, 0.25, 0.0125, 0.022, 21, 0.2, 1.8], ["both", 0.36, 0.25, 0.014, 0.025, 19, 0.22, 1.5], ["both", 0.36, 0.25, 0.016, 0.028, 17, 0.24, 1.3]] } },
    },
  },
  // Vertigo (vertigoRev 1, Dec 2026; docs/arcade-standard/vertigo.md "Levels"): plain data mirroring the sim's
  // VG_LEVELS (vertigo-check proves they agree). Widths are the deck's and the glass's half widths in course units;
  // speed is course units a second; curve is the turns' curvature (per unit); weak is a weak tile's chance (%); swing
  // a sliding platform's swing (% of the half width). Every deal at every level is proved at 200 (the deal re-draws a
  // course until the oracle flies it clean with every gem, under the plain pace).
  vertigo: {
    levels: {
      easy: { settings: { speed: 2.58, deck: 1.35, glass: 0.62, curve: 0.1, weak: 18, swing: 0, platforms: 0 } },
      hard: { settings: { speed: 3.11, deck: 0.85, glass: 0.4, curve: 0.17, weak: 40, swing: 60, platforms: 2 } },
      expert: { settings: { speed: 3.63, deck: 0.72, glass: 0.34, curve: 0.2, weak: 46, swing: 62, platforms: 2 } },
    },
  },
  // Outpost (outpostRev 3, 2 Jan 2027; docs/arcade-standard/outpost.md "outpostRev 3"): plain data mirroring the sim's
  // vyLevelSettings (outpost-valleys-check proves they agree). Waves, build spots, towers in the shop, kinds of enemy; coins
  // to start, a wave's wage and the percent of an enemy's pay; the first pause, the others and the bridge's hold in ticks;
  // enemy health, its rise a wave and speed in percent; coins left for that part in full. Every dealt seed is proved at 200.
  outpost: {
    levels: {
      easy: { settings: { waves: 6, spots: 6, shop: 4, kinds: 3, coins: 150, wage: 55, pay: 80, first: 810, pause: 540, hold: 480, hp: 70, ramp: 20, pace: 122, keep: 130 } },
      hard: { settings: { waves: 6, spots: 6, shop: 5, kinds: 5, coins: 130, wage: 50, pay: 55, first: 720, pause: 480, hold: 435, hp: 80, ramp: 21, pace: 125, keep: 120 } },
      expert: { settings: { waves: 6, spots: 6, shop: 5, kinds: 6, coins: 130, wage: 50, pay: 50, first: 690, pause: 450, hold: 420, hp: 88, ramp: 22, pace: 126, keep: 110 } },
    },
  },
  // Bring It Down (bringdownRev 1, 27 Dec 2026; docs/arcade-standard/bringdown.md "Levels"): plain data mirroring the sim's
  // BRINGDOWN_LEVELS (bringdown-check proves they agree): towers in the city, homes, steel towers, gaps only a lean
  // crosses, falls that rock two (forks), charges a block, a rocking tower's ticks and its lean's ticks to go round. Every dealt seed is proved at 200.
  bringdown: {
    levels: {
      easy: { settings: { towers: 30, homes: 2, steel: 0, gaps: 2, forks: 0, charges: 3, rock: 156, turn: 78 } },
      hard: { settings: { towers: 50, homes: 8, steel: 4, gaps: 5, forks: 4, charges: 2, rock: 108, turn: 64 } },
      expert: { settings: { towers: 54, homes: 8, steel: 8, gaps: 5, forks: 4, charges: 2, rock: 96, turn: 58 } },
    },
  },
  // Curl Champ (stage 3, 16 Nov 2026; docs/arcade-standard/curling.md "Levels"): where the reds stop and the aids (curlRev 6: two in the
  // house at every level; curlRev 8, four stones: one thrown). Plain data mirroring the sim's CURL_REDS_V8 and CURL_LEVEL_AIDS
  // (curling-levels-check proves they agree); each level deals its own proved seeds (curlingDealV8.server.ts).
  curling: {
    levels: {
      easy: { settings: { reds: 2, thrown: 1, minCm: 60, maxCm: 130, houseZone: true, aimLine: "full" } },
      hard: { settings: { reds: 2, thrown: 1, minCm: 30, maxCm: 90, houseZone: true, aimLine: "third" } },
      expert: { settings: { reds: 2, thrown: 1, minCm: 20, maxCm: 70, houseZone: false, aimLine: "none" } },
    },
  },
  // Downhill (Dec 2026; the race since 31 Dec 2026, levels that really differ since downhillRev 6, 2 Jan 2027; docs/arcade-standard/downhill.md
  // "Levels"): one pair of skis and one 90 s clock for all; the levers are the mountain's steepness, the gates of each part (how many, metres/10
  // between them, across and half their width), how sharp the rolls' lips are, how long the village's run in is and how far a gate is dealt off
  // its place. Plain data mirroring the sim's DOWNHILL_LEVELS_V6 (downhill-race-check proves they agree); each level deals from its own
  // proved bank (downhillDealV6.server.ts), every seed at 200.
  downhill: {
    levels: {
      easy: { settings: { steep: 1040, wide: [7, 480, 62, 48], chute: [5, 450, 46, 41], slalom: [12, 178, 20, 27], rollHalf: 42, roundHalf: 48, lip: [130, 160], village: 3500, loose: 10 } },
      hard: { settings: { steep: 1070, wide: [11, 495, 70, 39], chute: [5, 435, 48, 38], slalom: [17, 160, 18, 24], rollHalf: 32, roundHalf: 36, lip: [160, 200], village: 2400, loose: 14, round: [6, 95, 180] } },
      expert: { settings: { steep: 1090, wide: [14, 485, 73, 38], chute: [6, 425, 49, 37], slalom: [17, 159, 18, 24], rollHalf: 30, roundHalf: 33, lip: [170, 215], village: 1700, loose: 16, round: [7, 90, 187] } },
    },
  },
};

/** A Retro game's entry: its table's three levels as settings (arcade games give no one-solution proof). */
function retroGameLevels<S extends object>(table: Readonly<Record<"easy" | "hard" | "expert", S>>): GameLevels {
  const plain = (s: S): Record<string, unknown> => ({ ...(s as Record<string, unknown>) });
  return { levels: { easy: { settings: plain(table.easy) }, hard: { settings: plain(table.hard) }, expert: { settings: plain(table.expert) } } };
}

/** The registry a caller reads (a check may stand in its own through `withGameLevels`). */
let registry: Partial<Record<string, GameLevels>> = GAME_LEVELS;

/** Checks only: run `fn` with another registry, restoring the real one after. */
export function withGameLevels<T>(stand: Partial<Record<string, GameLevels>>, fn: () => T): T {
  const before = registry;
  registry = stand;
  try {
    return fn();
  } finally {
    registry = before;
  }
}

/**
 * The registry in force: a check's own (withGameLevels, or the check-only `__DUELZ_GAME_LEVELS__` a browser check or
 * screenshot sets; a production build never reads it), else GAME_LEVELS.
 */
function current(): Partial<Record<string, GameLevels>> {
  if (registry !== GAME_LEVELS) return registry;
  return checkOverride<Partial<Record<string, GameLevels>>>("__DUELZ_GAME_LEVELS__") ?? registry;
}

/** The levels a game offers, in LEVELS order (always including Normal). */
export function levelsOf(type: string): Level[] {
  const own = current()[type]?.levels ?? {};
  return LEVELS.filter((level) => level === NORMAL || own[level as Exclude<Level, "normal">] !== undefined);
}

export function offersLevel(type: string, level: Level): boolean {
  return levelsOf(type).includes(level);
}

/** Whether a game has any level beyond Normal. */
export function hasLevels(type: string): boolean {
  return levelsOf(type).length > 1;
}

/** The level a game is actually played at when `requested` is asked for: Normal when it doesn't offer it. */
export function resolveLevel(type: string, requested: Level | null | undefined): Level {
  return requested && offersLevel(type, requested) ? requested : NORMAL;
}

/** A game's settings for a level, or null at Normal and for a level it doesn't offer. */
export function gameLevelSettings<S = Record<string, unknown>>(type: string, level: Level): S | null {
  if (level === NORMAL) return null;
  const entry = current()[type]?.levels[level as Exclude<Level, "normal">];
  return entry ? (entry.settings as S) : null;
}

/** A level's uniqueness proof, or null (Normal, an arcade game that gave none, or a level not offered). */
export function levelProof(type: string, level: Level): OneSolutionProof | null {
  if (level === NORMAL) return null;
  return current()[type]?.levels[level as Exclude<Level, "normal">]?.oneSolution ?? null;
}

/** Every game that offers a level beyond Normal (the tuning script and the checks walk them). */
export function gamesWithLevels(): string[] {
  return Object.keys(current()).filter((t) => hasLevels(t));
}
